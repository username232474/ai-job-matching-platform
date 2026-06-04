export const runtime = 'nodejs';

import { neon } from '@neondatabase/serverless';
import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import jwt from 'jsonwebtoken';
import { randomUUID } from 'crypto';
import { newId } from '@backend/lib/db/ids';

const sql = neon(process.env.DATABASE_URL!);
const JWT_SECRET = process.env.JWT_SECRET || 'your-secret-key-change-this';

/**
 * POST /api/auth/refresh
 * Reads the refresh_token cookie, validates it against the DB,
 * issues a new short-lived access token (15 min) and rotates the refresh token (7 days).
 */
export async function POST() {
  try {
    const cookieStore = await cookies();
    const refreshToken = cookieStore.get('refresh_token')?.value;

    if (!refreshToken) {
      return NextResponse.json({ error: 'No refresh token' }, { status: 401 });
    }

    // Validate refresh token in DB
    const rows = await sql`
      SELECT rt.*, u.email, u.name, u.role
      FROM refresh_tokens rt
      JOIN users u ON u.id = rt."userId"
      WHERE rt.token = ${refreshToken}
        AND rt."expiresAt" > NOW()
    `;

    if (rows.length === 0) {
      // Token not found or expired — clear the cookie
      cookieStore.delete('refresh_token');
      return NextResponse.json({ error: 'Invalid or expired refresh token' }, { status: 401 });
    }

    const record = rows[0];

    // Delete old refresh token (rotation)
    await sql`DELETE FROM refresh_tokens WHERE token = ${refreshToken}`;

    // Issue new access token (15 min)
    const accessToken = jwt.sign(
      {
        id: String(record.userId),
        email: String(record.email),
        name: String(record.name),
        role: String(record.role),
      },
      JWT_SECRET,
      { expiresIn: '15m' }
    );

    // Issue new refresh token (7 days)
    const newRefreshToken = randomUUID();
    const refreshId = newId('rt');
    const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);

    await sql`
      INSERT INTO refresh_tokens (id, "userId", token, "expiresAt", "createdAt")
      VALUES (${refreshId}, ${String(record.userId)}, ${newRefreshToken}, ${expiresAt.toISOString()}, NOW())
    `;

    // Set both cookies
    cookieStore.set('auth_token', accessToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: 60 * 15, // 15 minutes
      path: '/',
    });

    cookieStore.set('refresh_token', newRefreshToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: 60 * 60 * 24 * 7, // 7 days
      path: '/',
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Token refresh error:', error);
    return NextResponse.json({ error: 'Token refresh failed' }, { status: 500 });
  }
}
