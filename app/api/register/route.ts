export const runtime = 'nodejs';

import { neon } from '@neondatabase/serverless';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { randomUUID } from 'crypto';
import { newId } from '@/lib/db/ids';
import { protectAPI } from '@/lib/middleware/api-protection';
import { sendWelcomeEmail, sendEmailVerification } from '@/lib/email/send';

const sql = neon(process.env.DATABASE_URL!);
const JWT_SECRET =
  process.env.JWT_SECRET || 'your-super-secret-jwt-key-change-this-to-something-secure-32-chars';

export async function POST(request: Request) {
  // Apply rate limiting for auth endpoint
  const protection = await protectAPI(request as any, { rateLimitType: 'auth' });
  if (!protection.authorized) {
    return protection.response;
  }

  try {
    const { email, password, name, role } = await request.json();

    console.log('Registration attempt:', { email, name, role });

    // Validate input
    if (!email || !password || !name) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 });
    }

    if (password.length < 6) {
      return NextResponse.json(
        { error: 'Password must be at least 6 characters' },
        { status: 400 }
      );
    }

    // Check if user exists
    const existingUsers = await sql`
      SELECT id FROM users WHERE email = ${email}
    `;

    if (existingUsers.length > 0) {
      return NextResponse.json({ error: 'User already exists' }, { status: 400 });
    }

    // Hash password
    const hashedPassword = await bcrypt.hash(password, 10);

    // Create user
    const userId = newId('usr');
    const newUsers = await sql`
      INSERT INTO users (id, email, password, name, role, "isActive", "createdAt", "updatedAt")
      VALUES (${userId}, ${email}, ${hashedPassword}, ${name}, ${role || 'job_seeker'}, true, NOW(), NOW())
      RETURNING id, email, name, role
    `;

    const user = newUsers[0];
    console.log('User created:', user);

    // Create role-specific profile
    if (user.role === 'job_seeker' || user.role?.toUpperCase().includes('SEEKER')) {
      const jspId = newId('jsp');
      await sql`
        INSERT INTO job_seeker_profiles (id, "userId", "createdAt", "updatedAt")
        VALUES (${jspId}, ${user.id}, NOW(), NOW())
      `;
      console.log('Job seeker profile created for user:', user.id);
    }
    if (user.role === 'employer' || user.role?.toUpperCase().includes('EMPLOYER')) {
      const empId = newId('emp');
      await sql`
        INSERT INTO employer_profiles (id, "userId", "companyName", "createdAt", "updatedAt")
        VALUES (${empId}, ${user.id}, ${name}, NOW(), NOW())
      `;
    }

    // Short-lived access token (15 min)
    const accessToken = jwt.sign(
      {
        id: user.id,
        email: user.email,
        name: user.name,
        role: user.role,
      },
      JWT_SECRET,
      { expiresIn: '15m' }
    );

    // Refresh token (7 days) — stored in DB for rotation
    const refreshToken = randomUUID();
    const refreshId = newId('rt');
    const refreshExpiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);

    await sql`
      INSERT INTO refresh_tokens (id, "userId", token, "expiresAt", "createdAt")
      VALUES (${refreshId}, ${String(user.id)}, ${refreshToken}, ${refreshExpiresAt.toISOString()}, NOW())
    `;

    const cookieStore = await cookies();

    cookieStore.set('auth_token', accessToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: 60 * 15, // 15 minutes
      path: '/',
    });

    cookieStore.set('refresh_token', refreshToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: 60 * 60 * 24 * 7, // 7 days
      path: '/',
    });

    console.log('Tokens set, returning user data');

    // Send welcome + email verification (fire-and-forget)
    const verificationToken = randomUUID();
    const verificationId = newId('evt');
    const verificationExpiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000);
    try {
      await sql`
        INSERT INTO email_verification_tokens (id, "userId", token, "expiresAt", "createdAt")
        VALUES (${verificationId}, ${String(user.id)}, ${verificationToken}, ${verificationExpiresAt.toISOString()}, NOW())
      `;
      await sendWelcomeEmail(email, name);
      await sendEmailVerification(email, name, verificationToken);
    } catch (emailErr) {
      console.warn('Email send failed (non-fatal):', emailErr);
    }

    return NextResponse.json({
      success: true,
      user: {
        id: user.id,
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
