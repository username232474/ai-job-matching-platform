import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import jwt from 'jsonwebtoken';

const JWT_SECRET = process.env.JWT_SECRET || 'your-secret-key-change-this';

export function middleware(request: NextRequest) {
  const token = request.cookies.get('auth_token')?.value;
  const path = request.nextUrl.pathname;
  
  const publicPaths = ['/login', '/register'];
  const isPublicPath = publicPaths.some(publicPath => path.startsWith(publicPath));
  
  const publicApiPaths = ['/api/login', '/api/register', '/api/auth/me'];
  const isPublicApiPath = publicApiPaths.some(apiPath => path.startsWith(apiPath));
  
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
  } catch (error) {
    const loginUrl = new URL('/login', request.url);
    return NextResponse.redirect(loginUrl);
  }
}

export const config = {
  matcher: [
    '/dashboard/:path*',
    '/profile/:path*',
    '/jobs/:path*',
    '/api/((?!login|register|auth/me).)*',
  ],
};
