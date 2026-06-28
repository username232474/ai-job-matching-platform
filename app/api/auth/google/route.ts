export const runtime = 'nodejs';

import { NextRequest, NextResponse } from 'next/server';

function getAppOrigin(request: NextRequest): string {
  // NEXT_PUBLIC_APP_URL takes priority — it must match what's registered in Google Cloud Console.
  // Falling back to request headers causes redirect_uri_mismatch when host header differs.
  if (process.env.NEXT_PUBLIC_APP_URL) {
    return process.env.NEXT_PUBLIC_APP_URL.replace(/\/$/, '');
  }
  const forwardedHost = request.headers.get('x-forwarded-host');
  const forwardedProto = request.headers.get('x-forwarded-proto') ?? 'https';
  if (forwardedHost) {
    return `${forwardedProto}://${forwardedHost}`;
  }
  const host = request.headers.get('host');
  if (host) {
    const proto = (host.includes('localhost') || host.startsWith('127.')) ? 'http' : 'https';
    return `${proto}://${host}`;
  }
  return 'http://localhost:3000';
}

function googleOAuthConfigured(): boolean {
  return Boolean(
    process.env.GOOGLE_CLIENT_ID?.trim() &&
      process.env.GOOGLE_CLIENT_SECRET?.trim() &&
      !process.env.GOOGLE_CLIENT_SECRET?.startsWith('re_')
  );
}

/**
 * GET /api/auth/google
 * Redirects user to Google OAuth consent screen.
 */
export async function GET(request: NextRequest) {
  const appUrl = getAppOrigin(request);
  const redirectUri = `${appUrl}/api/auth/google/callback`;

  if (!googleOAuthConfigured()) {
    return NextResponse.redirect(`${appUrl}/login?error=google_not_configured`);
  }

  const params = new URLSearchParams({
    client_id: process.env.GOOGLE_CLIENT_ID!.trim(),
    redirect_uri: redirectUri,
    response_type: 'code',
    scope: 'openid email profile',
    access_type: 'offline',
    prompt: 'select_account',
  });

  console.log('[GOOGLE OAUTH] Initiating OAuth. redirect_uri:', redirectUri);

  return NextResponse.redirect(
    `https://accounts.google.com/o/oauth2/v2/auth?${params.toString()}`
  );
}
