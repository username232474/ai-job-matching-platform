export const runtime = 'nodejs';

import { neon } from '@neondatabase/serverless';
import { NextRequest, NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth/get-user';
import { randomUUID } from 'crypto';
import { newId } from '@/lib/db/ids';
import { sendEmailVerification } from '@/lib/email/send';

const sql = neon(process.env.DATABASE_URL!);

// GET /api/auth/verify-email?token=xxx — validate and apply a verification token
// GET /api/auth/verify-email          — check current user's verification status
export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const token = searchParams.get('token');

  // Token-based verification from the email link
  if (token) {
    try {
      const rows = await sql`
        SELECT evt.*, u.email, u.name
        FROM email_verification_tokens evt
        JOIN users u ON u.id = evt."userId"
        WHERE evt.token = ${token}
          AND evt."usedAt" IS NULL
          AND evt."expiresAt" > NOW()
      `;

      if (rows.length === 0) {
        return NextResponse.json({ error: 'Invalid or expired verification token' }, { status: 400 });
      }

      const record = rows[0];

      await sql`
        UPDATE users
        SET "emailVerified" = true, "updatedAt" = NOW()
        WHERE id = ${String(record.userId)}
      `;

      await sql`
        UPDATE email_verification_tokens
        SET "usedAt" = NOW()
        WHERE token = ${token}
      `;

      return NextResponse.json({ success: true, message: 'Email verified successfully!' });
    } catch (error) {
      console.error('Token verify error:', error);
      return NextResponse.json({ error: 'Verification failed' }, { status: 500 });
    }
  }

  // Status check for logged-in user
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const rows = await sql`
      SELECT "emailVerified" FROM users WHERE id = ${user.id}
    `;

    if (rows.length === 0) {
      return NextResponse.json({ error: 'User not found' }, { status: 404 });
    }

    return NextResponse.json({ verified: !!rows[0].emailVerified });
  } catch (error) {
    console.error('Verify email GET error:', error);
    return NextResponse.json({ error: 'Failed to fetch verification status' }, { status: 500 });
  }
}

// POST /api/auth/verify-email — resend verification email to currently logged-in user
export async function POST() {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const userRows = await sql`SELECT email, name, "emailVerified" FROM users WHERE id = ${user.id}`;
    if (!userRows.length) return NextResponse.json({ error: 'User not found' }, { status: 404 });

    if (userRows[0].emailVerified) {
      return NextResponse.json({ message: 'Email is already verified' });
    }

    // Invalidate old tokens
    await sql`DELETE FROM email_verification_tokens WHERE "userId" = ${user.id} AND "usedAt" IS NULL`;

    const token = randomUUID();
    const id = newId('evt');
    const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000);

    await sql`
      INSERT INTO email_verification_tokens (id, "userId", token, "expiresAt", "createdAt")
      VALUES (${id}, ${user.id}, ${token}, ${expiresAt.toISOString()}, NOW())
    `;

    await sendEmailVerification(String(userRows[0].email), String(userRows[0].name), token);

    return NextResponse.json({ success: true, message: 'Verification email sent!' });
  } catch (error) {
    console.error('Resend verify email error:', error);
    return NextResponse.json({ error: 'Failed to send verification email' }, { status: 500 });
  }
}
