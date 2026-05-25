import { neon } from '@neondatabase/serverless';
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { newId } from '@/lib/db/ids';

const sql = neon(process.env.DATABASE_URL!);
const JWT_SECRET = process.env.JWT_SECRET || 'your-super-secret-jwt-key-change-this-to-something-secure-32-chars';

export async function POST(request: Request) {
  try {
    const { email, password, name, role } = await request.json();

    console.log('Registration attempt:', { email, name, role });

    // Validate input
    if (!email || !password || !name) {
      return NextResponse.json(
        { error: "Missing required fields" },
        { status: 400 }
      );
    }

    if (password.length < 6) {
      return NextResponse.json(
        { error: "Password must be at least 6 characters" },
        { status: 400 }
      );
    }

    // Check if user exists
    const existingUsers = await sql`
      SELECT id FROM users WHERE email = ${email}
    `;
    
    if (existingUsers.length > 0) {
      return NextResponse.json(
        { error: "User already exists" },
        { status: 400 }
      );
    }

    // Hash password
    const hashedPassword = await bcrypt.hash(password, 10);

    // Create user — id must be provided (no serial default on this table)
    const userId = newId('usr');
    const newUsers = await sql`
      INSERT INTO users (id, email, password, name, role, "isActive", "createdAt", "updatedAt")
      VALUES (${userId}, ${email}, ${hashedPassword}, ${name}, ${role || 'job_seeker'}, true, NOW(), NOW())
      RETURNING id, email, name, role
    `;
    
    const user = newUsers[0];
    console.log('User created:', user);

    // Create job seeker profile if role is job_seeker
    if (user.role === 'job_seeker' || user.role?.toUpperCase().includes('SEEKER')) {
      const jspId = `jsp_${Date.now()}`;
      await sql`
        INSERT INTO job_seeker_profiles (id, "userId", "createdAt", "updatedAt")
        VALUES (${jspId}, ${user.id}, NOW(), NOW())
      `;
      console.log('Job seeker profile created for user:', user.id);
    }
    if (user.role === 'employer' || user.role?.toUpperCase().includes('EMPLOYER')) {
      const empId = `emp_${Date.now()}`;
      await sql`
        INSERT INTO employer_profiles (id, "userId", "companyName", "createdAt", "updatedAt")
        VALUES (${empId}, ${user.id}, ${name}, NOW(), NOW())
      `;
    }

    // Create JWT token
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

    // Set cookie
    const cookieStore = await cookies();
    cookieStore.set('auth_token', token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: 60 * 60 * 24 * 30, // 30 days
      path: '/',
    });

    console.log('Token set, returning user data');

    return NextResponse.json({
      success: true,
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        role: user.role,
      }
    });
  } catch (error) {
    console.error('Registration error:', error);
    return NextResponse.json(
      { error: "Failed to register user" },
      { status: 500 }
    );
  }
}
