import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import jwt from 'jsonwebtoken';

const JWT_SECRET = process.env.JWT_SECRET || 'your-secret-key-change-this';

// Rate limiting configuration
// Development: very permissive. Production: enforce stricter limits.
const isDev = process.env.NODE_ENV !== 'production';
const RATE_LIMIT_CONFIG = {
  windowMs: 15 * 60 * 1000, // 15 minutes
  maxRequests: isDev ? 5000 : 300,  // page requests
  apiRequests: isDev ? 2000 : 150,  // API requests
};

// In-memory rate limiting store (for production, use Redis)
const rateLimitStore = new Map<string, { count: number; resetTime: number }>();

function checkRateLimit(identifier: string, isApiRoute: boolean): boolean {
  const now = Date.now();
  const maxRequests = isApiRoute ? RATE_LIMIT_CONFIG.apiRequests : RATE_LIMIT_CONFIG.maxRequests;
  
  const record = rateLimitStore.get(identifier);
  
  if (!record || now > record.resetTime) {
    rateLimitStore.set(identifier, {
      count: 1,
      resetTime: now + RATE_LIMIT_CONFIG.windowMs,
    });
    return true;
  }
  
  if (record.count >= maxRequests) {
    return false;
  }
  
  record.count++;
  return true;
}

// CSRF token validation — skipped for auth endpoints and same-origin requests
function validateCSRF(request: NextRequest): boolean {
  // GET requests never need CSRF
  if (request.method === 'GET') return true;

  const path = request.nextUrl.pathname;

  // Auth endpoints are public — no session to protect, CSRF doesn't apply
  const csrfExempt = [
    '/api/login',
    '/api/register',
    '/api/auth/',
    '/api/chat',
  ];
  if (csrfExempt.some((p) => path.startsWith(p))) return true;

  // Allow same-origin requests (Origin or Referer header matches app URL)
  const appUrl = process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000';
  const allowedOrigins = [
    appUrl,
    'http://localhost:3000',
    'http://localhost:3001',
    // Vercel deployment URLs — add production domain here if NEXT_PUBLIC_APP_URL is not set
    ...(process.env.VERCEL_URL ? [`https://${process.env.VERCEL_URL}`] : []),
    ...(process.env.VERCEL_BRANCH_URL ? [`https://${process.env.VERCEL_BRANCH_URL}`] : []),
  ];

  const origin = request.headers.get('origin');
  if (origin && allowedOrigins.includes(origin)) return true;

  const referer = request.headers.get('referer');
  if (referer && allowedOrigins.some((o) => referer.startsWith(o))) return true;

  return false;
}

function decodeJwtPayload(token: string): any {
  try {
    const parts = token.split('.');
    if (parts.length !== 3) return null;
    const base64Url = parts[1];
    const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/');
    const jsonPayload = atob(base64);
    return JSON.parse(jsonPayload);
  } catch {
    return null;
  }
}

// Next.js proxy: this function runs for every matched request.
export default function proxy(request: NextRequest): NextResponse {
  const token = request.cookies.get('auth_token')?.value;
  const refreshToken = request.cookies.get('refresh_token')?.value;
  const path = request.nextUrl.pathname;
  const isApiRoute = path.startsWith('/api');

  // Maintenance mode — set MAINTENANCE_MODE=true in .env.local to enable
  // Only admins can access; everyone else sees the maintenance page
  const maintenanceMode = process.env.MAINTENANCE_MODE === 'true';
  if (maintenanceMode) {
    const isMaintenanceExempt =
      path === '/login' ||
      path === '/maintenance' ||
      path.startsWith('/api/auth/') ||
      path.startsWith('/api/login') ||
      path.startsWith('/_next/') ||
      path.startsWith('/favicon');
    if (!isMaintenanceExempt) {
      // Allow admins through
      if (token) {
        try {
          const payload = decodeJwtPayload(token);
          if (payload?.role === 'admin') {
            // Admin — let them through
          } else {
            return NextResponse.redirect(new URL('/maintenance', request.url));
          }
        } catch {
          return NextResponse.redirect(new URL('/maintenance', request.url));
        }
      } else {
        return NextResponse.redirect(new URL('/maintenance', request.url));
      }
    }
  }
  
  // Rate limiting
  const ip = request.headers.get('x-forwarded-for') || 
            request.headers.get('x-real-ip') || 
            'unknown';
  
  if (!checkRateLimit(ip, isApiRoute)) {
    return NextResponse.json(
      { error: 'Too many requests. Please try again later.' },
      { status: 429 }
    );
  }
  
  // CSRF protection for state-changing requests
  if (!validateCSRF(request)) {
    return NextResponse.json(
      { error: 'Invalid CSRF token' },
      { status: 403 }
    );
  }
  
  // '/' exact match = landing page (always public)
  const publicPaths = ['/', '/login', '/register', '/jobs', '/onboarding'];
  const isPublicPath =
    path === '/' || publicPaths.some((publicPath) => path.startsWith(publicPath));

  const publicApiPaths = ['/api/login', '/api/register', '/api/auth/me', '/api/chat', '/api/jobs'];
  const isPublicApiPath = publicApiPaths.some(apiPath => path.startsWith(apiPath));
  
  // Skip auth check for public routes
  if (isPublicPath || isPublicApiPath) {
    const response = NextResponse.next();
    addSecurityHeaders(response);
    return response;
  }
  
  // 1. Redirect to /login if no session tokens exist
  if (!token && !refreshToken) {
    const loginUrl = new URL('/login', request.url);
    loginUrl.searchParams.set('callbackUrl', path);
    return NextResponse.redirect(loginUrl);
  }

  if (token) {
    try {
      jwt.verify(token, JWT_SECRET);
      
      // 2. Role-Based Access Control (RBAC) redirects
      const payload = decodeJwtPayload(token);
      if (payload) {
        const userRole = String(payload.role || '').toUpperCase();

        // Email verification enforcement — block protected pages until verified
        // The JWT payload includes emailVerified if set during login/register
        const emailVerificationExempt = [
          '/verify-email',
          '/api/',
          '/login',
          '/register',
          '/onboarding',
          '/',
        ];
        const needsVerification =
          payload.emailVerified === false &&
          !emailVerificationExempt.some((p) => path === p || path.startsWith(p));

        if (needsVerification) {
          return NextResponse.redirect(new URL('/verify-email', request.url));
        }

        // Employer & Admin route protection
        if (
          (path.startsWith('/employer') || path === '/jobs/create') &&
          !userRole.includes('EMPLOYER') &&
          !userRole.includes('ADMIN')
        ) {
          return NextResponse.redirect(new URL('/dashboard', request.url));
        }

        // Job Seeker & Admin route protection
        if (
          (path === '/saved-jobs' || path.startsWith('/applications')) &&
          !userRole.includes('SEEKER') &&
          !userRole.includes('ADMIN')
        ) {
          return NextResponse.redirect(new URL('/dashboard', request.url));
        }
      }
      
      const response = NextResponse.next();
      addSecurityHeaders(response);
      return response;
    } catch (error) {
      // Access token expired, but if refresh token is present, allow Next.js server to try silenty rotating
      if (refreshToken) {
        const response = NextResponse.next();
        addSecurityHeaders(response);
        return response;
      }
      const loginUrl = new URL('/login', request.url);
      return NextResponse.redirect(loginUrl);
    }
  }
  
  // Allow silent refresh in API/Server Component layer
  const response = NextResponse.next();
  addSecurityHeaders(response);
  return response;
}

function addSecurityHeaders(response: NextResponse): NextResponse {
  response.headers.set('X-DNS-Prefetch-Control', 'on');
  response.headers.set('Strict-Transport-Security', 'max-age=63072000; includeSubDomains; preload');
  response.headers.set('X-Frame-Options', 'SAMEORIGIN');
  response.headers.set('X-Content-Type-Options', 'nosniff');
  response.headers.set('X-XSS-Protection', '1; mode=block');
  response.headers.set('Referrer-Policy', 'strict-origin-when-cross-origin');
  return response;
}

export const config = {
  matcher: [
    /*
     * Match all request paths except:
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico (favicon file)
     * - public files
     */
    '/((?!_next/static|_next/image|favicon.ico|public|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)',
  ],
};