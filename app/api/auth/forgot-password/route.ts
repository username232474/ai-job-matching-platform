export const runtime = 'nodejs';

import { neon } from '@neondatabase/serverless';
import { NextResponse } from 'next/server';
import { randomUUID } from 'crypto';
import { sendPasswordResetEmail } from '@/lib/email/send';

const sql = neon(process.env.DATABASE_URL!);

export async function POST(request: Request) {
  try {
    const { email } = await request.json();
    if (!email) return NextResponse.json({ error: 'Email is required' }, { status: 400 });

    const users = await sql`SELECT id, name FROM users WHERE email = ${email}`;

    // Always return success to prevent email enumeration
    if (users.length === 0) return NextResponse.json({ success: true });

    const user = users[0];
    const token = randomUUID();
    const expiresAt = new Date(Date.now() + 60 * 60 * 1000); // 1 hour

    await sql`DELETE FROM password_reset_tokens WHERE user_id = ${user.id} AND used_at IS NULL`;
    await sql`
      INSERT INTO password_reset_tokens (user_id, token, expires_at)
      VALUES (${user.id}, ${token}, ${expiresAt.toISOString()})
    `;

    await sendPasswordResetEmail(email, String(user.name), token);
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Forgot password error:', error);
    return NextResponse.json({ error: 'Failed to process request' }, { status: 500 });
  }
}
