import { neon } from '@neondatabase/serverless';
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';

const sql = neon(process.env.DATABASE_URL!);
const JWT_SECRET = process.env.JWT_SECRET || 'your-secret-key-change-this';

export async function POST(request: Request) {
  try {
    const { email, password } = await request.json();

    const users = await sql`
      SELECT * FROM users WHERE email = ${email}
    `;
    
    const user = users[0];

    if (!user) {
      return NextResponse.json({ error: "User not found" }, { status: 401 });
    }

    const hash = user.password ?? user.password_hash;
    const isValid = hash ? await bcrypt.compare(password, hash) : false;

    if (!isValid) {
      return NextResponse.json({ error: "Invalid password" }, { status: 401 });
    }

    if (user.is_active === false || user.isActive === false) {
      return NextResponse.json({ error: "Account is deactivated" }, { status: 401 });
    }

    const token = jwt.sign(
      { 
        id: user.id, 
        email: user.email, 
        name: user.name,
        role: user.role 
      },
      JWT_SECRET,
      { expiresIn: '30d' }
    );

    const cookieStore = await cookies();
    cookieStore.set('auth_token', token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: 60 * 60 * 24 * 30,
      path: '/',
    });

    return NextResponse.json({ 
      success: true, 
      user: { 
        id: user.id, 
        email: user.email, 
        name: user.name, 
        role: user.role 
      } 
    });
  } catch (error) {
    console.error('Login error:', error);
    return NextResponse.json({ error: "Login failed" }, { status: 500 });
  }
}
