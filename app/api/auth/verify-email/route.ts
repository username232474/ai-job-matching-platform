export const runtime = 'nodejs';

import { sql } from '@backend/lib/db/client';
import { NextRequest, NextResponse } from 'next/server';
import { getCurrentUser } from '@backend/lib/auth/get-user';
import { randomUUID } from 'crypto';
import { sendEmailVerification } from '@backend/lib/email/send';


// GET ?token=xxx  — verify from email link
// GET (no token)  — check current user's status
export async function GET(request: NextRequest) {
  const token = new URL(request.url).searchParams.get('token');

  if (token) {
    try {
      const rows = await sql`
        SELECT evt.user_id AS "userId", u.email, u.name
        FROM email_verification_tokens evt
        JOIN users u ON u.id = evt.user_id
        WHERE evt.token = ${token}
          AND evt.used_at IS NULL
          AND evt.expires_at > NOW()
      `;
      if (rows.length === 0) {
        return NextResponse.json({ error: 'Invalid or expired token' }, { status: 400 });
      }
      // Mark email as verified in users table
      await sql`UPDATE users SET email_verified = true, updated_at = NOW() WHERE id = ${rows[0].userId}`;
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
    const rows = await sql`SELECT "emailVerified" FROM users WHERE id = ${user.id}`;
    const verified = rows[0]?.emailVerified === true;
    return NextResponse.json({ verified });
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
    // id is serial — do NOT supply it
    await sql`
      INSERT INTO email_verification_tokens (user_id, token, expires_at, created_at)
      VALUES (${user.id}, ${token}, ${expiresAt.toISOString()}, NOW())
    `;

    const result = await sendEmailVerification(String(userRows[0].email), String(userRows[0].name), token);

    if (!result.success) {
      return NextResponse.json({
        error: result.error?.includes('RESEND_API_KEY')
          ? 'Email service is not configured. Contact the administrator.'
          : 'Failed to send email. Please try again.',
      }, { status: 500 });
    }

    return NextResponse.json({ success: true, message: 'Verification email sent! Check your inbox.' });
  } catch (error) {
    console.error('Resend verify error:', error);
    return NextResponse.json({ error: 'Failed to send email' }, { status: 500 });
  }
}
