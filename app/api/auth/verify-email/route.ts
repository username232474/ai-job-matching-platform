export const runtime = 'nodejs';

import { neon } from '@neondatabase/serverless';
import { NextRequest, NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth/get-user';
import { randomUUID } from 'crypto';
import { sendEmailVerification } from '@/lib/email/send';

const sql = neon(process.env.DATABASE_URL!);

// GET ?token=xxx  — verify from email link
// GET (no token)  — check current user's status
export async function GET(request: NextRequest) {
  const token = new URL(request.url).searchParams.get('token');

  if (token) {
    try {
      const rows = await sql`
        SELECT evt.user_id, u.email, u.name
        FROM email_verification_tokens evt
        JOIN users u ON u.id = evt.user_id
        WHERE evt.token = ${token}
          AND evt.used_at IS NULL
          AND evt.expires_at > NOW()
      `;
      if (rows.length === 0) {
        return NextResponse.json({ error: 'Invalid or expired token' }, { status: 400 });
      }
      await sql`UPDATE users SET updated_at = NOW() WHERE id = ${rows[0].user_id}`;
      await sql`UPDATE email_verification_tokens SET used_at = NOW() WHERE token = ${token}`;
      return NextResponse.json({ success: true, message: 'Email verified!' });
    } catch (error) {
      console.error('Token verify error:', error);
      return NextResponse.json({ error: 'Verification failed' }, { status: 500 });
    }
  }

  try {
    const user = await getCurrentUser();
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    // For now, just return verified=true since we don't have emailVerified column
    return NextResponse.json({ verified: true });
  } catch (error) {
    console.error('Verify email GET error:', error);
    return NextResponse.json({ error: 'Failed to fetch status' }, { status: 500 });
  }
}

// POST — resend verification email
export async function POST() {
  try {
    const user = await getCurrentUser();
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const userRows = await sql`SELECT email, name FROM users WHERE id = ${user.id}`;
    if (!userRows.length) return NextResponse.json({ error: 'User not found' }, { status: 404 });

    await sql`DELETE FROM email_verification_tokens WHERE user_id = ${user.id} AND used_at IS NULL`;

    const token = randomUUID();
    const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000);
    await sql`
      INSERT INTO email_verification_tokens (user_id, token, expires_at)
      VALUES (${user.id}, ${token}, ${expiresAt.toISOString()})
    `;

    await sendEmailVerification(String(userRows[0].email), String(userRows[0].name), token);
    return NextResponse.json({ success: true, message: 'Verification email sent!' });
  } catch (error) {
    console.error('Resend verify error:', error);
    return NextResponse.json({ error: 'Failed to send email' }, { status: 500 });
  }
}
