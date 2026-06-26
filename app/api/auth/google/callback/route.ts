export const runtime = 'nodejs';

import { NextRequest, NextResponse } from 'next/server';
import { sql } from '@backend/lib/db/client';
import jwt from 'jsonwebtoken';
import { cookies } from 'next/headers';
import { randomUUID } from 'crypto';
import https from 'https';
import dns from 'dns';

const JWT_SECRET = process.env.JWT_SECRET || 'your-secret-key-change-this';

function getAppOrigin(request: NextRequest): string {
  const forwardedHost = request.headers.get('x-forwarded-host');
  const forwardedProto = request.headers.get('x-forwarded-proto') ?? 'https';
  if (forwardedHost) return `${forwardedProto}://${forwardedHost}`;
  const host = request.headers.get('host');
  if (host) {
    const proto = (host.includes('localhost') || host.startsWith('127.')) ? 'http' : 'https';
    return `${proto}://${host}`;
  }
  return process.env.NEXT_PUBLIC_APP_URL ?? 'http://localhost:3000';
}

const GOOGLE_TIMEOUT_MS = 10_000;

/**
 * Resolve a hostname to its first IPv4 address using dns.lookup (same as curl/system resolver).
 * https.request's internal resolution can produce AggregateError (empty message, ETIMEDOUT)
 * when getaddrinfo returns multiple IPs and all attempts race/timeout simultaneously.
 */
function resolveHost(hostname: string): Promise<string> {
  return new Promise((resolve, reject) => {
    dns.lookup(hostname, { family: 4 }, (err, address) => {
      if (err) reject(err);
      else resolve(address);
    });
  });
}

/** Native HTTPS POST — resolves DNS first to avoid AggregateError on multi-IP hostnames */
async function httpsPost(hostname: string, path: string, body: string, extraHeaders?: Record<string, string>): Promise<string> {
  const ip = await resolveHost(hostname);
  return new Promise((resolve, reject) => {
    const req = https.request(
      {
        host: ip,
        servername: hostname, // TLS SNI
        path,
        method: 'POST',
        timeout: GOOGLE_TIMEOUT_MS,
        headers: {
          'Host': hostname,
          'Content-Type': 'application/x-www-form-urlencoded',
          'Content-Length': Buffer.byteLength(body),
          ...extraHeaders,
        },
      },
      (res) => {
        let data = '';
        res.on('data', (chunk) => { data += chunk; });
        res.on('end', () => resolve(data));
      }
    );
    req.on('timeout', () => {
      req.destroy(new Error(`HTTPS POST to ${hostname}${path} timed out after ${GOOGLE_TIMEOUT_MS}ms`));
    });
    req.on('error', reject);
    req.write(body);
    req.end();
  });
}

/** Native HTTPS GET — resolves DNS first to avoid AggregateError on multi-IP hostnames */
async function httpsGet(hostname: string, path: string, headers: Record<string, string>): Promise<string> {
  const ip = await resolveHost(hostname);
  return new Promise((resolve, reject) => {
    const req = https.request(
      {
        host: ip,
        servername: hostname, // TLS SNI
        path,
        method: 'GET',
        timeout: GOOGLE_TIMEOUT_MS,
        headers: { 'Host': hostname, ...headers },
      },
      (res) => {
        let data = '';
        res.on('data', (chunk) => { data += chunk; });
        res.on('end', () => resolve(data));
      }
    );
    req.on('timeout', () => {
      req.destroy(new Error(`HTTPS GET to ${hostname}${path} timed out after ${GOOGLE_TIMEOUT_MS}ms`));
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

  try {
    const clientId = process.env.GOOGLE_CLIENT_ID?.trim();
    const clientSecret = process.env.GOOGLE_CLIENT_SECRET?.trim();
    if (!clientId || !clientSecret || clientSecret.startsWith('re_')) {
      return NextResponse.redirect(`${appUrl}/login?error=google_not_configured`);
    }
    const redirectUri = `${appUrl}/api/auth/google/callback`;

    // Exchange code for tokens using native https (not fetch/undici)
    let tokenData: Record<string, unknown>;
    try {
      const body = new URLSearchParams({
        code,
        client_id: clientId,
        client_secret: clientSecret,
        redirect_uri: redirectUri,
        grant_type: 'authorization_code',
      }).toString();

      const raw = await httpsPost('oauth2.googleapis.com', '/token', body);
      tokenData = JSON.parse(raw) as Record<string, unknown>;

      if (!tokenData.access_token) {
        const msg = String(tokenData.error_description ?? tokenData.error ?? 'token exchange failed');
        console.error('[GOOGLE OAUTH] Token exchange failed:', tokenData);
        return NextResponse.redirect(`${appUrl}/login?error=google_token_failed&message=${encodeURIComponent(msg)}`);
      }
    } catch (netErr) {
      const msg = netErr instanceof Error ? netErr.message : String(netErr);
      console.error('[GOOGLE OAUTH] Network error during token exchange:', msg);
      return NextResponse.redirect(`${appUrl}/login?error=google_failed&message=${encodeURIComponent(`Network error reaching Google: ${msg.substring(0, 80)}`)}`);
    }

    // Get user info using native https
    let googleUser: Record<string, unknown>;
    try {
      const raw = await httpsGet('www.googleapis.com', '/oauth2/v2/userinfo', {
        Authorization: `Bearer ${tokenData.access_token}`,
      });
      googleUser = JSON.parse(raw) as Record<string, unknown>;
    } catch (netErr) {
      const msg = netErr instanceof Error ? netErr.message : String(netErr);
      console.error('[GOOGLE OAUTH] Network error fetching user info:', msg);
      return NextResponse.redirect(`${appUrl}/login?error=google_failed&message=${encodeURIComponent(`Network error fetching user info: ${msg.substring(0, 80)}`)}`);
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
    const cookieOpts = { httpOnly: true, secure: process.env.NODE_ENV === 'production', sameSite: 'lax' as const, path: '/' };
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
