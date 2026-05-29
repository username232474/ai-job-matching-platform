import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import jwt from 'jsonwebtoken';

const JWT_SECRET = process.env.JWT_SECRET || 'your-secret-key-change-this';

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

// Next.js 16 proxy API: this function runs for every matched request.
export function proxy(request: NextRequest): NextResponse {
  const token = request.cookies.get('auth_token')?.value;
  const refreshToken = request.cookies.get('refresh_token')?.value;
  const path = request.nextUrl.pathname;
  
  const publicPaths = ['/login', '/register'];
  const isPublicPath = publicPaths.some(publicPath => path.startsWith(publicPath));
  
  const publicApiPaths = ['/api/login', '/api/register', '/api/auth/me'];
  const isPublicApiPath = publicApiPaths.some(apiPath => path.startsWith(apiPath));
  
  if (isPublicPath || isPublicApiPath) {
    return NextResponse.next();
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
      
      return NextResponse.next();
    } catch (error) {
      // Access token expired, but if refresh token is present, allow Next.js server to try silenty rotating
      if (refreshToken) {
        return NextResponse.next();
      }
      const loginUrl = new URL('/login', request.url);
      return NextResponse.redirect(loginUrl);
    }
  }
  
  // Allow silent refresh in API/Server Component layer
  return NextResponse.next();
}

export const config = {
  matcher: [
    '/dashboard/:path*',
    '/profile/:path*',
    '/jobs/:path*',
    '/applications/:path*',
    '/employer/:path*',
    '/saved-jobs',
    '/search-analytics',
    '/api/((?!login|register|auth/me).)*',
  ],
};
