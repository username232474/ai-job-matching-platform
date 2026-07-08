export const runtime = 'nodejs';

import { sql } from '@backend/lib/db/client';
import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import jwt from 'jsonwebtoken';
import { randomUUID } from 'crypto';

const JWT_SECRET = process.env.JWT_SECRET || 'your-secret-key-change-this';

export async function POST() {
  try {
    const cookieStore = await cookies();
    const refreshToken = cookieStore.get('refresh_token')?.value;

    if (!refreshToken) {
      return NextResponse.json({ error: 'No refresh token' }, { status: 401 });
    }

    // Confirmed columns: refresh_tokens(id, userId, token, expiresAt, createdAt)
    const rows = await sql`
      SELECT rt."userId", u.email, u.name, u.role, u."emailVerified"
      FROM refresh_tokens rt
      JOIN users u ON u.id = rt."userId"
      WHERE rt.token = ${refreshToken}
        AND rt."expiresAt" > NOW()
    `;

    if (rows.length === 0) {
      cookieStore.delete('refresh_token');
      return NextResponse.json({ error: 'Invalid or expired refresh token', code: 'session_expired' }, { status: 401 });
    }

    const record = rows[0];

    await sql`DELETE FROM refresh_tokens WHERE token = ${refreshToken}`;

    const newRefreshToken = randomUUID();
    const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);

    await sql`
      INSERT INTO refresh_tokens (id, "userId", token, "expiresAt", "createdAt")
      VALUES (${randomUUID()}, ${record.userId}, ${newRefreshToken}, ${expiresAt.toISOString()}, NOW())
    `;

    const accessToken = jwt.sign(
      { id: String(record.userId), email: record.email, name: record.name, role: record.role, emailVerified: record.emailVerified === true },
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
