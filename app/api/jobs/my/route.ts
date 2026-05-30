import { neon } from '@neondatabase/serverless';
import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import jwt from 'jsonwebtoken';

const sql = neon(process.env.DATABASE_URL!);
const SECRET = process.env.JWT_SECRET || 'secret';

async function getUser() {
  const token = (await cookies()).get('auth_token')?.value;
  if (!token) return null;
  try {
    return jwt.verify(token, SECRET) as any;
  } catch {
    return null;
  }
}

export async function GET() {
  try {
    const user = await getUser();
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized - Please login' }, { status: 401 });
    }
    
    if (user.role !== 'employer') {
      return NextResponse.json({ error: 'Unauthorized - Employers only' }, { status: 403 });
    }
    
    const jobs = await sql`
      SELECT * FROM jobs WHERE "employerId" = ${user.id} ORDER BY "createdAt" DESC
    `;
    
    return NextResponse.json({ jobs });
  } catch (error) {
    console.error('Error fetching employer jobs:', error);
    return NextResponse.json({ error: 'Failed to fetch jobs' }, { status: 500 });
  }
}
