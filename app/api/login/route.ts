export const runtime = 'nodejs';

import { neon } from '@neondatabase/serverless';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { randomUUID } from 'crypto';
import { protectAPI } from '@/lib/middleware/api-protection';

const sql = neon(process.env.DATABASE_URL!, {
  fetchConnectionCache: true,
  connectionTimeoutMillis: 30000,
});
const JWT_SECRET = process.env.JWT_SECRET || 'your-secret-key-change-this';

function quoteIdentifier(identifier: string) {
  if (!/^[A-Za-z_][A-Za-z0-9_]*$/.test(identifier)) {
    throw new Error('Invalid database identifier');
  }
  return `"${identifier}"`;
}

async function deleteRefreshTokens(userId: string) {
  await sql`DELETE FROM refresh_tokens WHERE "userId" = ${userId}`;
}

async function insertRefreshToken(userId: string, token: string, expiresAt: Date) {
  await deleteRefreshTokens(userId);
  
  try {
    await sql`
      INSERT INTO refresh_tokens (id, "userId", token, "expiresAt", "createdAt")
      VALUES (${randomUUID()}, ${userId}, ${token}, ${expiresAt.toISOString()}, NOW())
    `;
  } catch {
    // If it still fails, throw the error
    throw new Error('Failed to create refresh token');
  }
}

export async function POST(request: Request) {
  const protection = await protectAPI(request as any, { rateLimitType: 'auth' });
  if (!protection.authorized) return protection.response;

  try {
    const { email, password } = await request.json();

    if (!email || !password) {
      return NextResponse.json({ error: 'Email and password are required' }, { status: 400 });
    }

    // Use actual column names from schema - quote camelCase identifiers
    const users = await sql`
      SELECT id, email, name, role, password, "isActive", "emailVerified", "createdAt", "updatedAt"
      FROM users
      WHERE email = ${email}
    `;

    const user = users[0];
    if (!user) {
      return NextResponse.json({ error: 'Invalid email or password' }, { status: 401 });
    }

    if (user.isActive === false) {
      return NextResponse.json({ error: 'Account is deactivated' }, { status: 401 });
    }

    const isValid = user.password
      ? await bcrypt.compare(password, user.password)
      : false;

    if (!isValid) {
      return NextResponse.json({ error: 'Invalid email or password' }, { status: 401 });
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

    await insertRefreshToken(String(user.id), refreshToken, refreshExpiresAt);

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

    return NextResponse.json({
      success: true,
      mustChangePassword: !!user.mustChangePassword,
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
