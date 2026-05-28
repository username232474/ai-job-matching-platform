import { cookies } from 'next/headers';
import jwt from 'jsonwebtoken';

const JWT_SECRET = process.env.JWT_SECRET || 'your-secret-key-change-this';

export interface AuthUser {
  id: string;
  email: string;
  name: string;
  role: string;
}

/**
 * Attempt to silently refresh tokens using the refresh_token cookie.
 * Returns the user payload on success, null otherwise.
 * Sets new auth_token and refresh_token cookies in-place.
 */
async function tryAutoRefresh(): Promise<AuthUser | null> {
  try {
    const cookieStore = await cookies();
    const refreshToken = cookieStore.get('refresh_token')?.value;
    if (!refreshToken) return null;

    // Validate against DB and rotate
    const { neon } = await import('@neondatabase/serverless');
    const { randomUUID } = await import('crypto');
    const { newId } = await import('@/lib/db/ids');

    const sql = neon(process.env.DATABASE_URL!);

    const rows = await sql`
      SELECT rt.*, u.email, u.name, u.role
      FROM refresh_tokens rt
      JOIN users u ON u.id = rt."userId"
      WHERE rt.token = ${refreshToken}
        AND rt."expiresAt" > NOW()
    `;

    if (rows.length === 0) return null;

    const record = rows[0];

    // Rotate refresh token
    await sql`DELETE FROM refresh_tokens WHERE token = ${refreshToken}`;

    const newRefreshToken = randomUUID();
    const refreshId = newId('rt');
    const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);

    await sql`
      INSERT INTO refresh_tokens (id, "userId", token, "expiresAt", "createdAt")
      VALUES (${refreshId}, ${String(record.userId)}, ${newRefreshToken}, ${expiresAt.toISOString()}, NOW())
    `;

    const newAccessToken = jwt.sign(
      {
        id: String(record.userId),
        email: String(record.email),
        name: String(record.name),
        role: String(record.role),
      },
      JWT_SECRET,
      { expiresIn: '15m' }
    );

    cookieStore.set('auth_token', newAccessToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: 60 * 15,
      path: '/',
    });

    cookieStore.set('refresh_token', newRefreshToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: 60 * 60 * 24 * 7,
      path: '/',
    });

    return {
      id: String(record.userId),
      email: String(record.email),
      name: String(record.name),
      role: String(record.role),
    };
  } catch {
    return null;
  }
}

export async function getCurrentUser(): Promise<AuthUser | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get('auth_token')?.value;

  if (token) {
    try {
      const payload = jwt.verify(token, JWT_SECRET) as {
        id: string | number;
        email: string;
        name: string;
        role: string;
      };
      return {
        id: String(payload.id),
        email: payload.email,
        name: payload.name,
        role: payload.role,
      };
    } catch (err) {
      // Token expired or invalid — attempt auto-refresh if we have a refresh token
      const isExpired =
        err instanceof jwt.TokenExpiredError || err instanceof jwt.JsonWebTokenError;
      if (isExpired) {
        return tryAutoRefresh();
      }
      return null;
    }
  }

  // No access token — try refresh
  return tryAutoRefresh();
}

export function requireRole(user: AuthUser | null, roles: string[]): AuthUser | null {
  if (!user) return null;
  const r = user.role.toUpperCase();
  const ok = roles.some((allowed) => {
    const a = allowed.toUpperCase();
    if (a === 'JOB_SEEKER') return r.includes('SEEKER');
    if (a === 'EMPLOYER') return r.includes('EMPLOYER');
    if (a === 'ADMIN') return r.includes('ADMIN');
    return r === a;
  });
  return ok ? user : null;
}
