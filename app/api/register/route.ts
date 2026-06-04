export const runtime = 'nodejs';

import { neon } from '@neondatabase/serverless';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { randomUUID } from 'crypto';
import { protectAPI } from '@/lib/middleware/api-protection';
import { sendWelcomeEmail, sendEmailVerification } from '@/lib/email/send';

const sql = neon(process.env.DATABASE_URL!);
const JWT_SECRET =
  process.env.JWT_SECRET || 'your-super-secret-jwt-key-change-this-to-something-secure-32-chars';

export async function POST(request: Request) {
  const protection = await protectAPI(request as any, { rateLimitType: 'auth' });
  if (!protection.authorized) return protection.response;

  try {
    const { email, password, name, role } = await request.json();

    if (!email || !password || !name) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 });
    }

    if (password.length < 6) {
      return NextResponse.json({ error: 'Password must be at least 6 characters' }, { status: 400 });
    }

    // Check duplicate
    const existing = await sql`SELECT id FROM users WHERE email = ${email}`;
    if (existing.length > 0) {
      return NextResponse.json({ error: 'Email already registered' }, { status: 400 });
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    const userRole = role || 'job_seeker';

    // Insert user — DB uses snake_case columns
    const newUsers = await sql`
      INSERT INTO users (email, password_hash, name, role, is_active, created_at, updated_at)
      VALUES (${email}, ${hashedPassword}, ${name}, ${userRole}, true, NOW(), NOW())
      RETURNING id, email, name, role
    `;

    const user = newUsers[0];

    // Create role-specific profile
    if (userRole === 'job_seeker') {
      await sql`
        INSERT INTO job_seeker_profiles (user_id, created_at, updated_at)
        VALUES (${user.id}, NOW(), NOW())
      `.catch(() => {}); // ignore if already exists
    }
    if (userRole === 'employer') {
      await sql`
        INSERT INTO employer_profiles (user_id, company_name, created_at, updated_at)
        VALUES (${user.id}, ${name}, NOW(), NOW())
      `.catch(() => {});
    }

    // Short-lived access token (15 min)
    const accessToken = jwt.sign(
      { id: user.id, email: user.email, name: user.name, role: user.role },
      JWT_SECRET,
      { expiresIn: '15m' }
    );

    // Refresh token (7 days)
    const refreshToken = randomUUID();
    const refreshExpiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);

    await sql`
      INSERT INTO refresh_tokens (user_id, token, expires_at)
      VALUES (${user.id}, ${refreshToken}, ${refreshExpiresAt.toISOString()})
    `;

    const cookieStore = await cookies();
    cookieStore.set('auth_token', accessToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: 60 * 15,
      path: '/',
    });
    cookieStore.set('refresh_token', refreshToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: 60 * 60 * 24 * 7,
      path: '/',
    });

    // Send welcome + verification email (non-fatal)
    try {
      const verificationToken = randomUUID();
      const verificationExpiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000);
      await sql`
        INSERT INTO email_verification_tokens (user_id, token, expires_at)
        VALUES (${user.id}, ${verificationToken}, ${verificationExpiresAt.toISOString()})
      `;
      await sendWelcomeEmail(email, name);
      await sendEmailVerification(email, name, verificationToken);
    } catch (emailErr) {
      console.warn('Email send failed (non-fatal):', emailErr);
    }

    return NextResponse.json({
      success: true,
      user: {
        id: String(user.id),
        email: user.email,
        name: user.name,
        role: user.role,
      },
    });
  } catch (error) {
    console.error('Registration error:', error);
    return NextResponse.json({ error: 'Failed to register user' }, { status: 500 });
  }
}
