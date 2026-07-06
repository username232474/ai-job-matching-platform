import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import jwt from 'jsonwebtoken';

// Must match the ACCESS_SECRET used in src/backend/lib/auth/tokens.ts
const JWT_SECRET = process.env.JWT_SECRET || 'your-access-secret-change-this';

const isDev = process.env.NODE_ENV !== 'production';
const RATE_LIMIT_CONFIG = {
  windowMs: 15 * 60 * 1000,
  maxRequests: isDev ? 5000 : 300,
  apiRequests: isDev ? 2000 : 150,
};

const rateLimitStore = new Map<string, { count: number; resetTime: number }>();

function checkRateLimit(identifier: string, isApiRoute: boolean): boolean {
  const now = Date.now();
  const maxRequests = isApiRoute ? RATE_LIMIT_CONFIG.apiRequests : RATE_LIMIT_CONFIG.maxRequests;
  const record = rateLimitStore.get(identifier);
  if (!record || now > record.resetTime) {
    rateLimitStore.set(identifier, { count: 1, resetTime: now + RATE_LIMIT_CONFIG.windowMs });
    return true;
  }
  if (record.count >= maxRequests) return false;
  record.count++;
  return true;
}

function validateCSRF(request: NextRequest): boolean {
  if (request.method === 'GET') return true;
  const path = request.nextUrl.pathname;
  const csrfExempt = ['/api/login', '/api/register', '/api/auth/', '/api/chat'];
  if (csrfExempt.some((p) => path.startsWith(p))) return true;
  const appUrl = process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000';
  const allowedOrigins = [
    appUrl,
    'http://localhost:3000',
    'http://localhost:3001',
    ...(process.env.VERCEL_URL ? [`https://${process.env.VERCEL_URL}`] : []),
    ...(process.env.VERCEL_BRANCH_URL ? [`https://${process.env.VERCEL_BRANCH_URL}`] : []),
  ];
  const origin = request.headers.get('origin');
  if (origin && allowedOrigins.includes(origin)) return true;
  const referer = request.headers.get('referer');
  if (referer && allowedOrigins.some((o) => referer.startsWith(o))) return true;
  return false;
}

function decodeJwtPayload(token: string): { role?: string; id?: string; emailVerified?: boolean } | null {
  try {
    const parts = token.split('.');
    if (parts.length !== 3) return null;
    const base64 = parts[1].replace(/-/g, '+').replace(/_/g, '/');
    return JSON.parse(atob(base64));
  } catch {
    return null;
  }
}

function getRoleHome(role: string): string {
  if (role === 'admin') return '/admin';
  if (role === 'employer') return '/employer/dashboard';
  return '/dashboard';
}

export function proxy(request: NextRequest): NextResponse {
  const token = request.cookies.get('auth_token')?.value;
  const refreshToken = request.cookies.get('refresh_token')?.value;
  const path = request.nextUrl.pathname;
  const isApiRoute = path.startsWith('/api');

  // ── Maintenance mode ───────────────────────────────────────────────────────
  if (process.env.MAINTENANCE_MODE === 'true') {
    const exempt =
      path === '/login' || path === '/maintenance' ||
      path.startsWith('/api/auth/') || path.startsWith('/api/login') ||
      path.startsWith('/_next/') || path.startsWith('/favicon');
    if (!exempt) {
      const payload = token ? decodeJwtPayload(token) : null;
      if (payload?.role !== 'admin') {
        return NextResponse.redirect(new URL('/maintenance', request.url));
      }
    }
  }

  // ── Rate limiting ──────────────────────────────────────────────────────────
  const ip = request.headers.get('x-forwarded-for') || request.headers.get('x-real-ip') || 'unknown';
  if (!checkRateLimit(ip, isApiRoute)) {
    return NextResponse.json({ error: 'Too many requests. Please try again later.' }, { status: 429 });
  }

  // ── CSRF ───────────────────────────────────────────────────────────────────
  if (!validateCSRF(request)) {
    return NextResponse.json({ error: 'Invalid CSRF token' }, { status: 403 });
  }

  // ── Public routes — no auth needed ─────────────────────────────────────────
  const publicPaths = ['/', '/login', '/register', '/jobs', '/onboarding', '/about', '/blog', '/contact', '/faq', '/pricing'];
  const publicApiPaths = ['/api/login', '/api/register', '/api/auth/me', '/api/chat', '/api/jobs'];
  const isPublic =
    path === '/' ||
    publicPaths.some((p) => path.startsWith(p)) ||
    publicApiPaths.some((p) => path.startsWith(p));

  if (isPublic) {
    // Redirect already-logged-in users away from /login and /register
    if ((path === '/login' || path === '/register') && token) {
      const payload = decodeJwtPayload(token);
      if (payload?.role) {
        return NextResponse.redirect(new URL(getRoleHome(payload.role), request.url));
      }
    }
    return addSecurityHeaders(NextResponse.next());
  }

  // ── Protected routes — must be authenticated ───────────────────────────────
  if (!token && !refreshToken) {
    const loginUrl = new URL('/login', request.url);
    loginUrl.searchParams.set('callbackUrl', path);
    return NextResponse.redirect(loginUrl);
  }

  if (token) {
    try {
      jwt.verify(token, JWT_SECRET);
      const payload = decodeJwtPayload(token);
      const role = String(payload?.role || '').toLowerCase();

      // Email verification enforcement
      const emailVerificationExempt = ['/verify-email', '/api/', '/login', '/register', '/onboarding', '/'];
      const needsVerification =
        payload?.emailVerified === false &&
        !emailVerificationExempt.some((p) => path === p || path.startsWith(p));
      if (needsVerification) {
        return NextResponse.redirect(new URL('/verify-email', request.url));
      }

      // Redirect /dashboard to the correct role home
      if (path === '/dashboard' && role !== 'job_seeker' && role !== 'candidate') {
        return NextResponse.redirect(new URL(getRoleHome(role), request.url));
      }

      // Admin-only routes
      if (path.startsWith('/admin') && role !== 'admin') {
        return NextResponse.redirect(new URL(getRoleHome(role), request.url));
      }

      // Employer-only routes
      if (path.startsWith('/employer') && role !== 'employer' && role !== 'admin') {
        return NextResponse.redirect(new URL('/dashboard', request.url));
      }

      // Job-seeker-only routes
      if (
        (path === '/saved-jobs' ||
          path.startsWith('/applications') ||
          path === '/career-roadmap' ||
          path.startsWith('/profile/resume-report')) &&
        role !== 'job_seeker' &&
        role !== 'candidate' &&
        role !== 'admin'
      ) {
        return NextResponse.redirect(new URL(getRoleHome(role), request.url));
      }

      return addSecurityHeaders(NextResponse.next());
    } catch {
      // Token expired — allow through if refresh token present (silent rotation)
      if (refreshToken) return addSecurityHeaders(NextResponse.next());
      return NextResponse.redirect(new URL('/login', request.url));
    }
  }

  // Has refresh token but no access token — allow silent rotation
  return addSecurityHeaders(NextResponse.next());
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
    '/((?!_next/static|_next/image|favicon.ico|public|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)',
  ],
};
