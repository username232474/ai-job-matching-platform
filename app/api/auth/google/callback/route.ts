export const runtime = 'nodejs';

import { NextRequest, NextResponse } from 'next/server';
import { sql } from '@backend/lib/db/client';
import jwt from 'jsonwebtoken';
import { cookies } from 'next/headers';
import { randomUUID } from 'crypto';

const JWT_SECRET = process.env.JWT_SECRET || 'your-secret-key-change-this';

function getAppOrigin(request: NextRequest): string {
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
  return process.env.NEXT_PUBLIC_APP_URL ?? 'http://localhost:3000';
}

export async function GET(request: NextRequest) {
  const appUrl = getAppOrigin(request);
  const { searchParams } = new URL(request.url);
  const code = searchParams.get('code');
  const error = searchParams.get('error');

  if (error || !code) {
    return NextResponse.redirect(`${appUrl}/login?error=google_denied`);
  }

  try {
    const clientId = process.env.GOOGLE_CLIENT_ID?.trim();
    const clientSecret = process.env.GOOGLE_CLIENT_SECRET?.trim();
    if (!clientId || !clientSecret || clientSecret.startsWith('re_')) {
      return NextResponse.redirect(`${appUrl}/login?error=google_not_configured`);
    }
    const redirectUri = `${appUrl}/api/auth/google/callback`;

    // Exchange code for tokens — catch network errors separately
    let tokenData: Record<string, unknown>;
    try {
      const tokenRes = await fetch('https://oauth2.googleapis.com/token', {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({
          code,
          client_id: clientId,
          client_secret: clientSecret,
          redirect_uri: redirectUri,
          grant_type: 'authorization_code',
        }),
      });
      tokenData = await tokenRes.json() as Record<string, unknown>;
      if (!tokenRes.ok || !tokenData.access_token) {
        const msg = String(tokenData.error_description ?? tokenData.error ?? 'token exchange failed');
        console.error('[GOOGLE OAUTH] Token exchange failed:', tokenData);
        return NextResponse.redirect(`${appUrl}/login?error=google_token_failed&message=${encodeURIComponent(msg)}`);
      }
    } catch (netErr) {
      // fetch() itself threw — DNS failure, no network, TLS error, etc.
      const msg = netErr instanceof Error ? netErr.message : String(netErr);
      console.error('[GOOGLE OAUTH] Network error reaching Google token endpoint:', msg);
      return NextResponse.redirect(
        `${appUrl}/login?error=google_failed&message=${encodeURIComponent('Cannot reach Google servers. Check your internet connection and try again.')}`
      );
    }

    // Get user info from Google
    let googleUser: Record<string, unknown>;
    try {
      const userRes = await fetch('https://www.googleapis.com/oauth2/v2/userinfo', {
        headers: { Authorization: `Bearer ${tokenData.access_token}` },
      });
      googleUser = await userRes.json() as Record<string, unknown>;
    } catch (netErr) {
      const msg = netErr instanceof Error ? netErr.message : String(netErr);
      console.error('[GOOGLE OAUTH] Network error reaching Google userinfo:', msg);
      return NextResponse.redirect(
        `${appUrl}/login?error=google_failed&message=${encodeURIComponent('Cannot reach Google APIs. Check your internet connection.')}`
      );
    }

    if (!googleUser.email) {
      return NextResponse.redirect(`${appUrl}/login?error=google_no_email`);
    }

    // Find or create user
    const users = await sql`SELECT id, email, name, role, "emailVerified" FROM users WHERE email = ${String(googleUser.email)}`;
    let user = users[0];

    if (!user) {
      const newId = randomUUID();
      const name = String(googleUser.name ?? String(googleUser.email).split('@')[0]);
      const result = await sql`
        INSERT INTO users (id, email, name, role, password, "isActive", "emailVerified", "createdAt", "updatedAt")
        VALUES (${newId}, ${String(googleUser.email)}, ${name}, 'job_seeker', null, true, true, NOW(), NOW())
        RETURNING id, email, name, role, "emailVerified"
      `;
      user = result[0];
      await sql`
        INSERT INTO job_seeker_profiles (id, "userId", "createdAt", "updatedAt")
        VALUES (${randomUUID()}, ${user.id}, NOW(), NOW())
      `.catch(() => {});
    } else if (!user.emailVerified) {
      await sql`UPDATE users SET "emailVerified" = true, "updatedAt" = NOW() WHERE id = ${user.id}`;
      user.emailVerified = true;
    }

    // Issue JWT + refresh token
    const accessToken = jwt.sign(
      { id: user.id, email: user.email, name: user.name, role: user.role },
      JWT_SECRET,
      { expiresIn: '15m' }
    );
    const refreshToken = randomUUID();
    const refreshExpiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);

    await sql`DELETE FROM refresh_tokens WHERE "userId" = ${user.id}`;
    await sql`
      INSERT INTO refresh_tokens (id, "userId", token, "expiresAt", "createdAt")
      VALUES (${randomUUID()}, ${user.id}, ${refreshToken}, ${refreshExpiresAt.toISOString()}, NOW())
    `;

    const cookieStore = await cookies();
    const cookieOpts = {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax' as const,
      path: '/',
    };
    cookieStore.set('auth_token', accessToken, { ...cookieOpts, maxAge: 60 * 15 });
    cookieStore.set('refresh_token', refreshToken, { ...cookieOpts, maxAge: 60 * 60 * 24 * 7 });

    const role = String(user.role);
    if (role === 'admin') return NextResponse.redirect(`${appUrl}/admin`);
    if (role === 'employer') return NextResponse.redirect(`${appUrl}/employer/dashboard`);
    return NextResponse.redirect(`${appUrl}/onboarding`);

  } catch (err) {
    console.error('Google OAuth callback error:', err);
    const message = err instanceof Error ? err.message : String(err);
    return NextResponse.redirect(`${appUrl}/login?error=google_failed&message=${encodeURIComponent(message.substring(0, 120))}`);
  }
}
