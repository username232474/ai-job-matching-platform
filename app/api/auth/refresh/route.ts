export const runtime = 'nodejs';

import { neon } from '@neondatabase/serverless';
import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import jwt from 'jsonwebtoken';
import { randomUUID } from 'crypto';

const sql = neon(process.env.DATABASE_URL!, {
  fetchConnectionCache: true,
  connectionTimeoutMillis: 30000,
});
const JWT_SECRET = process.env.JWT_SECRET || 'your-secret-key-change-this';

export async function POST() {
  try {
    const cookieStore = await cookies();
    const refreshToken = cookieStore.get('refresh_token')?.value;

    if (!refreshToken) {
      return NextResponse.json({ error: 'No refresh token' }, { status: 401 });
    }

    const rows = await sql`
      SELECT rt.user_id, u.email, u.name, u.role
      FROM refresh_tokens rt
      JOIN users u ON u.id = rt.user_id
      WHERE rt.token = ${refreshToken}
        AND rt.expires_at > NOW()
    `;

    if (rows.length === 0) {
      cookieStore.delete('refresh_token');
      return NextResponse.json({ error: 'Invalid or expired refresh token' }, { status: 401 });
    }

    const record = rows[0];

    // Rotate — delete old, insert new
    await sql`DELETE FROM refresh_tokens WHERE token = ${refreshToken}`;

    const newRefreshToken = randomUUID();
    const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);

    await sql`
      INSERT INTO refresh_tokens (user_id, token, expires_at)
      VALUES (${record.user_id}, ${newRefreshToken}, ${expiresAt.toISOString()})
    `;

    const accessToken = jwt.sign(
      { id: String(record.user_id), email: record.email, name: record.name, role: record.role },
      JWT_SECRET,
      { expiresIn: '15m' }
    );

    cookieStore.set('auth_token', accessToken, {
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

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Token refresh error:', error);
    return NextResponse.json({ error: 'Token refresh failed' }, { status: 500 });
  }
}
