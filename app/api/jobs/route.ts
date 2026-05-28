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

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');
    
    // If id parameter is provided, return single job
    if (id) {
      const jobId = parseInt(id);
      const result = await sql`
        SELECT j.*, u.name as company 
        FROM jobs j
        LEFT JOIN users u ON j.employer_id = u.id
        WHERE j.id = ${jobId}
      `;
      
      if (result.length === 0) {
        return NextResponse.json({ error: 'Job not found' }, { status: 404 });
      }
      return NextResponse.json({ job: result[0] });
    }
    
    // Otherwise return all jobs
    const jobs = await sql`
      SELECT j.*, u.name as company 
      FROM jobs j
      LEFT JOIN users u ON j.employer_id = u.id
      WHERE j.is_active = true 
      ORDER BY j.created_at DESC
    `;
    return NextResponse.json({ jobs });
  } catch (error) {
    console.error('Error:', error);
    return NextResponse.json({ error: 'Failed to fetch jobs' }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const user = await getUser();
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized - Please login' }, { status: 401 });
    }
    if (user.role !== 'employer') {
      return NextResponse.json({ error: 'Unauthorized - Employers only' }, { status: 403 });
    }
    
    const body = await request.json();
    const { title, description, location, salaryMin, salaryMax, jobType, experienceLevel } = body;
    
    const result = await sql`
      INSERT INTO jobs (employer_id, title, description, location, salary_min, salary_max, job_type, experience_level, is_active)
      VALUES (${user.id}, ${title}, ${description}, ${location}, ${salaryMin}, ${salaryMax}, ${jobType}, ${experienceLevel}, true)
      RETURNING id
    `;
    
    return NextResponse.json({ success: true, jobId: result[0].id });
  } catch (error) {
    console.error('Error creating job:', error);
    return NextResponse.json({ error: 'Failed to create job' }, { status: 500 });
  }
}
