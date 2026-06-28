export const runtime = 'nodejs';

import { NextRequest, NextResponse } from 'next/server';
import { sql } from '@backend/lib/db/client';
import jwt from 'jsonwebtoken';
import { cookies } from 'next/headers';
import { randomUUID } from 'crypto';

const JWT_SECRET = process.env.JWT_SECRET || 'your-secret-key-change-this';

function getAppOrigin(request: NextRequest): string {
  if (process.env.NEXT_PUBLIC_APP_URL) {
    return process.env.NEXT_PUBLIC_APP_URL.replace(/\/$/, '');
  }
  const forwardedHost = request.headers.get('x-forwarded-host');
  const forwardedProto = request.headers.get('x-forwarded-proto') ?? 'https';
  if (forwardedHost) return `${forwardedProto}://${forwardedHost}`;
  const host = request.headers.get('host');
  if (host) {
    const proto = host.includes('localhost') || host.startsWith('127.') ? 'http' : 'https';
    return `${proto}://${host}`;
  }
  return 'http://localhost:3000';
}

export async function GET(request: NextRequest) {
  const appUrl = getAppOrigin(request);
  const { searchParams } = new URL(request.url);
  const code = searchParams.get('code');
  const error = searchParams.get('error');

  if (error || !code) {
    return NextResponse.redirect(`${appUrl}/login?error=google_denied`);
  }

  const clientId = process.env.GOOGLE_CLIENT_ID?.trim();
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET?.trim();

  if (!clientId || !clientSecret) {
    return NextResponse.redirect(`${appUrl}/login?error=google_not_configured`);
  }

  const redirectUri = `${appUrl}/api/auth/google/callback`;

  try {
    // ── Step 1: Exchange code for tokens ──────────────────────────────────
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

    const tokenData = await tokenRes.json() as Record<string, unknown>;

    if (!tokenData.access_token) {
      const msg = String(tokenData.error_description ?? tokenData.error ?? 'token exchange failed');
      console.error('[GOOGLE OAUTH] Token exchange failed:', tokenData);
      return NextResponse.redirect(
        `${appUrl}/login?error=google_token_failed&message=${encodeURIComponent(msg)}`
      );
    }

    // ── Step 2: Fetch Google user info ────────────────────────────────────
    const userRes = await fetch('https://www.googleapis.com/oauth2/v2/userinfo', {
      headers: { Authorization: `Bearer ${tokenData.access_token}` },
    });

    const googleUser = await userRes.json() as Record<string, unknown>;

    if (!googleUser.email) {
      return NextResponse.redirect(`${appUrl}/login?error=google_no_email`);
    }

    // ── Step 3: Find or create user in DB ─────────────────────────────────
    // DB schema: users.id = integer serial, all columns snake_case
    const existing = await sql`
      SELECT id, email, name, role, email_verified
      FROM users
      WHERE email = ${String(googleUser.email)}
    `;
    let user = existing[0];

    if (!user) {
      const name = String(googleUser.name ?? String(googleUser.email).split('@')[0]);
      const inserted = await sql`
        INSERT INTO users (email, name, role, password_hash, is_active, email_verified, created_at, updated_at)
        VALUES (${String(googleUser.email)}, ${name}, 'job_seeker', null, true, true, NOW(), NOW())
        RETURNING id, email, name, role, email_verified
      `;
      user = inserted[0];
      // Create job seeker profile (id is serial — don't supply it)
      await sql`
        INSERT INTO job_seeker_profiles (user_id, created_at, updated_at)
        VALUES (${user.id}, NOW(), NOW())
      `.catch(() => {});
    } else if (!user.email_verified) {
      await sql`UPDATE users SET email_verified = true, updated_at = NOW() WHERE id = ${user.id}`;
      user.email_verified = true;
    }

    // ── Step 4: Issue JWT + refresh token ─────────────────────────────────
    const accessToken = jwt.sign(
      { id: String(user.id), email: user.email, name: user.name, role: user.role },
      JWT_SECRET,
      { expiresIn: '15m' }
    );
    const refreshToken = randomUUID();
    const refreshExpiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);

    // refresh_tokens: id is serial (auto), user_id is integer
    await sql`DELETE FROM refresh_tokens WHERE user_id = ${user.id}`;
    await sql`
      INSERT INTO refresh_tokens (user_id, token, expires_at, created_at)
      VALUES (${user.id}, ${refreshToken}, ${refreshExpiresAt.toISOString()}, NOW())
    `;

    // ── Step 5: Set cookies and redirect ──────────────────────────────────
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
    console.error('[GOOGLE OAUTH] Callback error:', err);
    const message = err instanceof Error ? err.message : String(err);
    return NextResponse.redirect(
      `${appUrl}/login?error=google_failed&message=${encodeURIComponent(message.substring(0, 120))}`
    );
  }
}
