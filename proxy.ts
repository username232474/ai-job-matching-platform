import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import jwt from 'jsonwebtoken';

const JWT_SECRET = process.env.JWT_SECRET || 'your-secret-key-change-this';

export function proxy(request: NextRequest): NextResponse {
  const token = request.cookies.get('auth_token')?.value;
  const { pathname } = request.nextUrl;
  
  const publicPaths = ['/login', '/register'];
  const isPublicPath = publicPaths.some((path) => pathname.startsWith(path));
  
  const publicApiPaths = ['/api/login', '/api/register', '/api/auth/me'];
  const isPublicApiPath = publicApiPaths.some((path) => pathname.startsWith(path));
  
  if (isPublicPath || isPublicApiPath) {
    return NextResponse.next();
  }
  
  if (!token) {
    const loginUrl = new URL('/login', request.url);
    return NextResponse.redirect(loginUrl);
  }
  
  try {
    jwt.verify(token, JWT_SECRET);
    return NextResponse.next();
  } catch {
    const loginUrl = new URL('/login', request.url);
    return NextResponse.redirect(loginUrl);
  }
}

export const config = {
  matcher: [
    '/dashboard/:path*',
    '/profile/:path*',
    '/jobs/:path*',
    '/applications/:path*',
    '/api/((?!login|register|auth/me).)*',
  ],
};
