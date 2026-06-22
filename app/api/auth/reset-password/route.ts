export const runtime = 'nodejs';

import { sql } from '@backend/lib/db/client';
import { NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';

/**
 * POST /api/auth/reset-password
 * Body: { token: string, newPassword: string }
 */
export async function POST(request: Request) {
  try {
    const { token, newPassword } = await request.json();

    if (!token || !newPassword) {
      return NextResponse.json({ error: 'Token and new password are required' }, { status: 400 });
    }
    if (newPassword.length < 8) {
      return NextResponse.json({ error: 'Password must be at least 8 characters' }, { status: 400 });
    }

    // camelCase columns: userId, usedAt, expiresAt
    const rows = await sql`
      SELECT "userId", token
      FROM password_reset_tokens
      WHERE token = ${token}
        AND "usedAt" IS NULL
        AND "expiresAt" > NOW()
    `;

    if (rows.length === 0) {
      return NextResponse.json({ error: 'Invalid or expired reset link. Please request a new one.' }, { status: 400 });
    }

    const userId = String(rows[0].userId);
    const passwordHash = await bcrypt.hash(newPassword, 12);

    await sql`UPDATE users SET password = ${passwordHash}, "updatedAt" = NOW() WHERE id = ${userId}`;
    await sql`UPDATE password_reset_tokens SET "usedAt" = NOW() WHERE token = ${token}`;

    // Invalidate all sessions
    await sql`DELETE FROM refresh_tokens WHERE "userId" = ${userId}`;

    return NextResponse.json({ success: true, message: 'Password updated successfully. You can now log in.' });
  } catch (error) {
    console.error('Reset password error:', error);
    return NextResponse.json({ error: 'Failed to reset password' }, { status: 500 });
  }
}
