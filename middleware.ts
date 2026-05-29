import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { getCurrentUser, requireRole } from '@/lib/auth/get-user';

// Rate limiting configuration
const RATE_LIMIT_CONFIG = {
  windowMs: 15 * 60 * 1000, // 15 minutes
  maxRequests: 100, // Limit each IP to 100 requests per windowMs
  apiRequests: 50, // Stricter limit for API routes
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

// CSRF token validation
function validateCSRF(request: NextRequest): boolean {
  // For GET requests, CSRF is not required
  if (request.method === 'GET') {
    return true;
  }
  
  // For state-changing requests, check CSRF token
  const csrfToken = request.headers.get('x-csrf-token');
  const sessionCsrf = request.cookies.get('csrf_token')?.value;
  
  // In production, validate the token properly
  // For now, we'll allow requests with proper origin checks
  const origin = request.headers.get('origin');
  const allowedOrigins = [
    process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000',
    'http://localhost:3000',
  ];
  
  if (origin && allowedOrigins.includes(origin)) {
    return true;
  }
  
  // If no origin header, check referer
  const referer = request.headers.get('referer');
  if (referer && allowedOrigins.some(allowed => referer.startsWith(allowed))) {
    return true;
  }
  
  return false;
}

// Route protection configuration
const PROTECTED_ROUTES = [
  '/dashboard',
  '/profile',
  '/applications',
  '/saved-jobs',
  '/notifications',
  '/employer',
];

const API_ROUTES = [
  '/api/profile',
  '/api/skills',
  '/api/experience',
  '/api/education',
  '/api/applications',
  '/api/saved-jobs',
  '/api/saved-searches',
  '/api/recommendations',
  '/api/search',
];

const EMPLOYER_ROUTES = [
  '/employer',
  '/api/jobs',
];

const ADMIN_ROUTES = [
  '/admin',
];

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const isApiRoute = pathname.startsWith('/api');
  const isProtectedRoute = PROTECTED_ROUTES.some(route => pathname.startsWith(route));
  const isEmployerRoute = EMPLOYER_ROUTES.some(route => pathname.startsWith(route));
  const isAdminRoute = ADMIN_ROUTES.some(route => pathname.startsWith(route));
  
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
  
  // Skip auth check for public routes
  const publicRoutes = [
    '/',
    '/login',
    '/register',
    '/api/login',
    '/api/register',
    '/api/auth',
    '/api/jobs', // Public job listings
    '/api/search/autocomplete',
  ];
  
  if (publicRoutes.some(route => pathname.startsWith(route))) {
    return NextResponse.next();
  }
  
  // Check authentication for protected routes
  if (isProtectedRoute || isApiRoute) {
    const user = await getCurrentUser();
    
    if (!user) {
      // Redirect to login for protected pages
      if (!isApiRoute) {
        const loginUrl = new URL('/login', request.url);
        loginUrl.searchParams.set('redirect', pathname);
        return NextResponse.redirect(loginUrl);
      }
      
      // Return 401 for API routes
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }
    
    // Role-based access control
    if (isEmployerRoute) {
      const employerUser = requireRole(user, ['employer', 'admin']);
      if (!employerUser) {
        return NextResponse.json(
          { error: 'Employer access required' },
          { status: 403 }
        );
      }
    }
    
    if (isAdminRoute) {
      const adminUser = requireRole(user, ['admin']);
      if (!adminUser) {
        return NextResponse.json(
          { error: 'Admin access required' },
          { status: 403 }
        );
      }
    }
  }
  
  // Add security headers
  const response = NextResponse.next();
  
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
