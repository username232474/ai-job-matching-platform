export const runtime = 'nodejs';

import { sql } from '@backend/lib/db/client';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { randomUUID } from 'crypto';
import { protectAPI } from '@backend/lib/middleware/api-protection';

const JWT_SECRET = process.env.JWT_SECRET || 'your-secret-key-change-this';

export async function POST(request: Request) {
  const protection = await protectAPI(request as any, { rateLimitType: 'auth' });
  if (!protection.authorized) return protection.response;

  try {
    const { email, password } = await request.json();

    if (!email || !password) {
      return NextResponse.json({ error: 'Email and password are required' }, { status: 400 });
    }

    // DB uses snake_case columns; id is integer serial
    const users = await sql`
      SELECT id, email, name, role, password_hash, password, is_active, "emailVerified", "mustChangePassword"
      FROM users
      WHERE email = ${email}
    `;

    const user = users[0];
    if (!user) {
      return NextResponse.json({ error: 'Invalid email or password' }, { status: 401 });
    }

    if (user.is_active === false) {
      return NextResponse.json({ error: 'Account is deactivated' }, { status: 401 });
    }

    // Support both password_hash (original) and password (migration column)
    const storedHash = user.password_hash || user.password;
    const isValid = storedHash
      ? await bcrypt.compare(password, String(storedHash))
      : false;

    if (!isValid) {
      return NextResponse.json({ error: 'Invalid email or password' }, { status: 401 });
    }

    const accessToken = jwt.sign(
      { id: String(user.id), email: user.email, name: user.name, role: user.role, emailVerified: user.emailVerified === true },
      JWT_SECRET,
      { expiresIn: '15m' }
    );

    const refreshToken = randomUUID();
    const refreshExpiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);

    // refresh_tokens: id is serial (auto), user_id is integer
    await sql`DELETE FROM refresh_tokens WHERE user_id = ${user.id}`;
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

    return NextResponse.json({
      success: true,
      mustChangePassword: !!user.mustChangePassword,
      emailVerified: user.emailVerified === true,
      user: {
        id: String(user.id),
        email: user.email,
        name: user.name,
        role: user.role,
      },
    });
  } catch (error) {
    console.error('Login error:', error);
    return NextResponse.json({ error: error instanceof Error ? error.message : 'Login failed' }, { status: 500 });
  }
}
