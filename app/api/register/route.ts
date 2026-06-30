export const runtime = 'nodejs';

import { sql } from '@backend/lib/db/client';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { randomUUID } from 'crypto';
import { newId } from '@backend/lib/db/ids';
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

    // Strong password requirements
    if (password.length < 8) {
      return NextResponse.json({ error: 'Password must be at least 8 characters' }, { status: 400 });
    }
    if (!/[A-Z]/.test(password)) {
      return NextResponse.json({ error: 'Password must contain at least one uppercase letter' }, { status: 400 });
    }
    if (!/[0-9]/.test(password)) {
      return NextResponse.json({ error: 'Password must contain at least one number' }, { status: 400 });
    }
    if (!/[^A-Za-z0-9]/.test(password)) {
      return NextResponse.json({ error: 'Password must contain at least one special character' }, { status: 400 });
    }

    const existing = await sql`SELECT id FROM users WHERE email = ${email}`;
    if (existing.length > 0) {
      return NextResponse.json({ error: 'Email already registered' }, { status: 400 });
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    const userRole = role || 'job_seeker';
    const userId = randomUUID();

    // Actual DB columns (confirmed): id, email, name, password, role, isActive, createdAt, updatedAt, emailVerified
    const newUsers = await sql`
      INSERT INTO users (id, email, password, name, role, "isActive", "emailVerified", "createdAt", "updatedAt")
      VALUES (${userId}, ${email}, ${hashedPassword}, ${name}, ${userRole}, true, false, NOW(), NOW())
      RETURNING id, email, name, role
    `;
    const user = newUsers[0];

    // Create role-specific profile — confirmed columns: id, userId, createdAt, updatedAt
    if (userRole === 'job_seeker') {
      await sql`
        INSERT INTO job_seeker_profiles (id, "userId", "createdAt", "updatedAt")
        VALUES (${newId('jsp')}, ${user.id}, NOW(), NOW())
      `.catch(() => {});
    }
    if (userRole === 'employer') {
      await sql`
        INSERT INTO employer_profiles (id, "userId", "companyName", "createdAt", "updatedAt")
        VALUES (${newId('emp')}, ${user.id}, ${name}, NOW(), NOW())
      `.catch(() => {});
    }

    // Issue tokens — confirmed refresh_tokens columns: id, userId, token, expiresAt, createdAt
    const accessToken = jwt.sign(
      { id: String(user.id), email: user.email, name: user.name, role: user.role, emailVerified: false },
      JWT_SECRET,
      { expiresIn: '15m' }
    );

    const refreshToken = randomUUID();
    const refreshExpiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);

    await sql`
      INSERT INTO refresh_tokens (id, "userId", token, "expiresAt", "createdAt")
      VALUES (${randomUUID()}, ${user.id}, ${refreshToken}, ${refreshExpiresAt.toISOString()}, NOW())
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

    // Send verification email — confirmed email_verification_tokens columns: id, userId, token, expiresAt, usedAt, createdAt
    try {
      const verificationToken = randomUUID();
      const verificationExpiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000);
      await sql`
        INSERT INTO email_verification_tokens (id, "userId", token, "expiresAt", "createdAt")
        VALUES (${randomUUID()}, ${user.id}, ${verificationToken}, ${verificationExpiresAt.toISOString()}, NOW())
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
