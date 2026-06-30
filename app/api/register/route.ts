export const runtime = 'nodejs';

import { sql } from '@backend/lib/db/client';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { randomUUID } from 'crypto';
import { protectAPI } from '@backend/lib/middleware/api-protection';
import { sendWelcomeEmail, sendEmailVerification } from '@backend/lib/email/send';

const JWT_SECRET = process.env.JWT_SECRET || 'your-secret-key-change-this';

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

    // Check for existing account
    const existing = await sql`SELECT id FROM users WHERE email = ${email}`;
    if (existing.length > 0) {
      return NextResponse.json({ error: 'Email already registered' }, { status: 400 });
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    const userRole = role || 'job_seeker';

    // DB schema: id is serial (auto), use password_hash column, all snake_case
    const newUsers = await sql`
      INSERT INTO users (email, password_hash, name, role, is_active, "emailVerified", created_at, updated_at)
      VALUES (${email}, ${hashedPassword}, ${name}, ${userRole}, true, false, NOW(), NOW())
      RETURNING id, email, name, role
    `;
    const user = newUsers[0];

    // Create role-specific profile (id is serial, user_id is integer)
    if (userRole === 'job_seeker') {
      await sql`
        INSERT INTO job_seeker_profiles (user_id, created_at, updated_at)
        VALUES (${user.id}, NOW(), NOW())
      `.catch(() => {});
    }
    if (userRole === 'employer') {
      await sql`
        INSERT INTO employer_profiles (user_id, company_name, created_at, updated_at)
        VALUES (${user.id}, ${name}, NOW(), NOW())
      `.catch(() => {});
    }

    // Issue tokens
    const accessToken = jwt.sign(
      { id: String(user.id), email: user.email, name: user.name, role: user.role, emailVerified: false },
      JWT_SECRET,
      { expiresIn: '15m' }
    );

    const refreshToken = randomUUID();
    const refreshExpiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);

    await sql`
      INSERT INTO refresh_tokens (user_id, token, expires_at, created_at)
      VALUES (${user.id}, ${refreshToken}, ${refreshExpiresAt.toISOString()}, NOW())
    `;

    const cookieStore = await cookies();
    const cookieOpts = {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax' as const,
      path: '/',
    };
    cookieStore.set('auth_token', accessToken, { ...cookieOpts, maxAge: 60 * 15 });
    cookieStore.set('refresh_token', refreshToken, { ...cookieOpts, maxAge: 60 * 60 * 24 * 7 });

    // Send verification email (non-fatal)
    try {
      const verificationToken = randomUUID();
      const verificationExpiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000);
      await sql`
        INSERT INTO email_verification_tokens (user_id, token, expires_at, created_at)
        VALUES (${user.id}, ${verificationToken}, ${verificationExpiresAt.toISOString()}, NOW())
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
    const msg = error instanceof Error ? error.message : String(error);
    if (msg.includes('fetch failed') || msg.includes('ECONNREFUSED') || msg.includes('timeout')) {
      return NextResponse.json({ error: 'Database connection error. Please try again.' }, { status: 503 });
    }
    return NextResponse.json({ error: 'Failed to register user' }, { status: 500 });
  }
}
