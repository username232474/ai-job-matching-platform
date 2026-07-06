export const runtime = 'nodejs';

import { NextRequest, NextResponse } from 'next/server';
import { sql } from '@backend/lib/db/client';
import jwt from 'jsonwebtoken';
import { cookies } from 'next/headers';
import { randomUUID } from 'crypto';
import https from 'https';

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

/**
 * Make an HTTPS POST request using Node's built-in https module.
 * This avoids undici/fetch TLS issues in the Next.js server runtime.
 */
function httpsPost(url: string, body: string, headers: Record<string, string>): Promise<{ status: number; data: string }> {
  return new Promise((resolve, reject) => {
    const parsed = new URL(url);
    const options = {
      hostname: parsed.hostname,
      port: 443,
      path: parsed.pathname + parsed.search,
      method: 'POST',
      headers: {
        ...headers,
        'Content-Length': Buffer.byteLength(body),
      },
    };

    const req = https.request(options, (res) => {
      let data = '';
      res.on('data', (chunk) => { data += chunk; });
      res.on('end', () => resolve({ status: res.statusCode ?? 0, data }));
    });

    req.on('error', reject);
    req.write(body);
    req.end();
  });
}

/**
 * Make an HTTPS GET request using Node's built-in https module.
 */
function httpsGet(url: string, headers: Record<string, string>): Promise<{ status: number; data: string }> {
  return new Promise((resolve, reject) => {
    const parsed = new URL(url);
    const options = {
      hostname: parsed.hostname,
      port: 443,
      path: parsed.pathname + parsed.search,
      method: 'GET',
      headers,
    };

    const req = https.request(options, (res) => {
      let data = '';
      res.on('data', (chunk) => { data += chunk; });
      res.on('end', () => resolve({ status: res.statusCode ?? 0, data }));
    });

    req.on('error', reject);
    req.end();
  });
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
    // ── Step 1: Exchange code for tokens (using https module to avoid undici TLS issues) ──
    const tokenBody = new URLSearchParams({
      code,
      client_id: clientId,
      client_secret: clientSecret,
      redirect_uri: redirectUri,
      grant_type: 'authorization_code',
    }).toString();

    const tokenRes = await httpsPost(
      'https://oauth2.googleapis.com/token',
      tokenBody,
      { 'Content-Type': 'application/x-www-form-urlencoded' }
    );

    let tokenData: Record<string, unknown>;
    try {
      tokenData = JSON.parse(tokenRes.data);
    } catch {
      console.error('[GOOGLE OAUTH] Failed to parse token response:', tokenRes.data);
      return NextResponse.redirect(`${appUrl}/login?error=google_token_failed&message=${encodeURIComponent('Invalid token response')}`);
    }

    if (!tokenData.access_token) {
      const msg = String(tokenData.error_description ?? tokenData.error ?? 'token exchange failed');
      console.error('[GOOGLE OAUTH] Token exchange failed:', tokenData);
      return NextResponse.redirect(
        `${appUrl}/login?error=google_token_failed&message=${encodeURIComponent(msg)}`
      );
    }

    // ── Step 2: Fetch Google user info ────────────────────────────────────
    const userRes = await httpsGet(
      'https://www.googleapis.com/oauth2/v2/userinfo',
      { Authorization: `Bearer ${tokenData.access_token}` }
    );

    let googleUser: Record<string, unknown>;
    try {
      googleUser = JSON.parse(userRes.data);
    } catch {
      return NextResponse.redirect(`${appUrl}/login?error=google_failed&message=${encodeURIComponent('Could not fetch user info')}`);
    }

    if (!googleUser.email) {
      return NextResponse.redirect(`${appUrl}/login?error=google_no_email`);
    }

    // ── Step 3: Find or create user in DB ─────────────────────────────────
    const existing = await sql`
      SELECT id, email, name, role, "emailVerified"
      FROM users
      WHERE email = ${String(googleUser.email)}
    `;
    let user = existing[0];

    if (!user) {
      const name = String(googleUser.name ?? String(googleUser.email).split('@')[0]);
      const newUserId = randomUUID();
      const inserted = await sql`
        INSERT INTO users (id, email, name, role, password, "isActive", "emailVerified", "createdAt", "updatedAt")
        VALUES (${newUserId}, ${String(googleUser.email)}, ${name}, 'job_seeker', null, true, true, NOW(), NOW())
        RETURNING id, email, name, role, "emailVerified"
      `;
      user = inserted[0];
      await sql`
        INSERT INTO job_seeker_profiles (id, "userId", "createdAt", "updatedAt")
        VALUES (${randomUUID()}, ${user.id}, NOW(), NOW())
      `.catch(() => {});
    } else if (!user.emailVerified) {
      await sql`UPDATE users SET "emailVerified" = true, "updatedAt" = NOW() WHERE id = ${user.id}`;
      user.emailVerified = true;
    }

    // ── Step 4: Issue JWT + refresh token ─────────────────────────────────
    const accessToken = jwt.sign(
      { id: String(user.id), email: user.email, name: user.name, role: user.role, emailVerified: true },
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

    console.log(`[GOOGLE OAUTH] Success — user ${user.id} (${user.role}) signed in`);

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
