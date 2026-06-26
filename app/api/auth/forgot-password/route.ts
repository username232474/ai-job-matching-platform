export const runtime = 'nodejs';

import { sql } from '@backend/lib/db/client';
import { NextResponse } from 'next/server';
import { randomUUID } from 'crypto';
import { sendPasswordResetEmail } from '@backend/lib/email/send';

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

    // Correct camelCase columns: userId, usedAt, expiresAt
    await sql`DELETE FROM password_reset_tokens WHERE "userId" = ${user.id} AND "usedAt" IS NULL`;
    await sql`
      INSERT INTO password_reset_tokens (id, "userId", token, "expiresAt", "createdAt")
      VALUES (${randomUUID()}, ${user.id}, ${token}, ${expiresAt.toISOString()}, NOW())
    `;

    const emailResult = await sendPasswordResetEmail(email, String(user.name), token);
    if (!emailResult.success) {
      console.error('[FORGOT PASSWORD] Email send failed:', emailResult.error);
    }
    // Return success regardless to prevent email enumeration (but log failures for debugging)
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Forgot password error:', error);
    return NextResponse.json({ error: 'Failed to process request' }, { status: 500 });
  }
}
