export const runtime = 'nodejs';

import { neon } from '@neondatabase/serverless';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { randomUUID } from 'crypto';
import { newId } from '@backend/lib/db/ids';
import { protectAPI } from '@backend/lib/middleware/api-protection';

const sql = neon(process.env.DATABASE_URL!);
const JWT_SECRET = process.env.JWT_SECRET || 'your-secret-key-change-this';

export async function POST(request: Request) {
  // Apply rate limiting for auth endpoint
  const protection = await protectAPI(request as any, { rateLimitType: 'auth' });
  if (!protection.authorized) {
    return protection.response;
  }

  try {
    const { email, password } = await request.json();

    const users = await sql`
      SELECT * FROM users WHERE email = ${email}
    `;

    const user = users[0];

    if (!user) {
      return NextResponse.json({ error: 'User not found' }, { status: 401 });
    }

    const hash = user.password ?? user.password_hash;
    const isValid = hash ? await bcrypt.compare(password, hash) : false;

    if (!isValid) {
      return NextResponse.json({ error: 'Invalid password' }, { status: 401 });
    }

    if (user.is_active === false || user.isActive === false) {
      return NextResponse.json({ error: 'Account is deactivated' }, { status: 401 });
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

    // Clean up any old refresh tokens for this user
    await sql`DELETE FROM refresh_tokens WHERE "userId" = ${String(user.id)}`;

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

    return NextResponse.json({
      success: true,
      mustChangePassword: !!(user.must_change_password || user.mustChangePassword),
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        role: user.role,
      },
    });
  } catch (error) {
    console.error('Login error:', error);
    return NextResponse.json({ error: 'Login failed' }, { status: 500 });
  }
}
