export const runtime = 'nodejs';

import { neon } from '@neondatabase/serverless';
import { NextResponse } from 'next/server';
import { randomUUID } from 'crypto';
import { newId } from '@backend/lib/db/ids';

const sql = neon(process.env.DATABASE_URL!);

/**
 * POST /api/auth/forgot-password
 * Body: { email: string }
 *
 * Generates a password reset token valid for 1 hour.
 * In production this would send an email; in dev mode the token is returned directly.
 */
export async function POST(request: Request) {
  try {
    const { email } = await request.json();

    if (!email) {
      return NextResponse.json({ error: 'Email is required' }, { status: 400 });
    }

    const users = await sql`SELECT id FROM users WHERE email = ${email}`;

    // Always return success to prevent email enumeration
    if (users.length === 0) {
      return NextResponse.json({ success: true });
    }

    const userId = String(users[0].id);
    const token = randomUUID();
    const id = newId('prt');
    const expiresAt = new Date(Date.now() + 60 * 60 * 1000); // 1 hour

    // Invalidate any existing unused tokens for this user
    await sql`
      DELETE FROM password_reset_tokens
      WHERE "userId" = ${userId} AND "usedAt" IS NULL
    `;

    await sql`
      INSERT INTO password_reset_tokens (id, "userId", token, "expiresAt", "createdAt")
      VALUES (${id}, ${userId}, ${token}, ${expiresAt.toISOString()}, NOW())
    `;

    // In production: send email with reset link
    // For dev: return the token directly
    if (process.env.NODE_ENV !== 'production') {
      return NextResponse.json({ success: true, token, resetUrl: `/reset-password?token=${token}` });
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Forgot password error:', error);
    return NextResponse.json({ error: 'Failed to process request' }, { status: 500 });
  }
}
