export const runtime = 'nodejs';

import { neon } from '@neondatabase/serverless';
import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import jwt from 'jsonwebtoken';

const sql = neon(process.env.DATABASE_URL!, {
  fetchConnectionCache: true,
  connectionTimeoutMillis: 30000,
});
const JWT_SECRET = process.env.JWT_SECRET || 'your-secret-key-change-this';

export async function POST() {
  try {
    const cookieStore = await cookies();
    const refreshToken = cookieStore.get('refresh_token')?.value;
    const accessToken = cookieStore.get('auth_token')?.value;

    // Delete all refresh tokens for this user (complete session invalidation)
    if (refreshToken) {
      await sql`DELETE FROM refresh_tokens WHERE token = ${refreshToken}`;
    }

    // If we have an access token, also delete all refresh tokens for that user
    if (accessToken) {
      try {
        const payload = jwt.verify(accessToken, JWT_SECRET) as { id: string };
        await sql`DELETE FROM refresh_tokens WHERE "userId" = ${payload.id}`;
      } catch {
        // Token might be expired, that's okay
      }
    }

    // Clear all auth cookies
    cookieStore.delete('auth_token');
    cookieStore.delete('refresh_token');
    cookieStore.delete('csrf_token');

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Logout error:', error);
    // Still clear cookies even if DB delete fails
    const cookieStore = await cookies();
    cookieStore.delete('auth_token');
    cookieStore.delete('refresh_token');
    cookieStore.delete('csrf_token');
    return NextResponse.json({ success: true });
  }
}
