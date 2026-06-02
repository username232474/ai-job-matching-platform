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

// GET - Job details
export async function GET(req: Request, context: { params: any }) {
  const { params } = context;
  const jobId = parseInt(params.id);
  
  const jobs = await sql`
    SELECT j.*, u.name as company FROM jobs j 
    JOIN users u ON j.employer_id = u.id 
    WHERE j.id = ${jobId}
  `;
  
  if (jobs.length === 0) {
    return NextResponse.json({ error: 'Not found' }, { status: 404 });
  }
  
  const skills = await sql`
    SELECT s.name, js.importance FROM job_skills js 
    JOIN skills s ON js.skill_id = s.id 
    WHERE js.job_id = ${jobId}
  `;
  
  return NextResponse.json({ job: jobs[0], skills });
}

// PUT - Update job
export async function PUT(req: Request, context: { params: any }) {
  const { params } = context;
  const user = await getUser();
  const jobId = parseInt(params.id);
  
  const job = await sql`SELECT employer_id FROM jobs WHERE id = ${jobId}`;
  if (job.length === 0 || job[0].employer_id !== user?.id) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  
  const body = await req.json();
  const { title, description, location, salaryMin, salaryMax, jobType, experienceLevel } = body;
  
  await sql`
    UPDATE jobs SET 
      title = ${title}, description = ${description}, location = ${location},
      salary_min = ${salaryMin}, salary_max = ${salaryMax}, job_type = ${jobType},
      experience_level = ${experienceLevel}, updated_at = NOW()
    WHERE id = ${jobId}
  `;
  
  return NextResponse.json({ success: true });
}

// DELETE - Delete job
export async function DELETE(req: Request, context: { params: any }) {
  const { params } = context;
  const user = await getUser();
  const jobId = parseInt(params.id);
  
  const job = await sql`SELECT employer_id FROM jobs WHERE id = ${jobId}`;
  if (job.length === 0 || job[0].employer_id !== user?.id) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  
  await sql`DELETE FROM job_skills WHERE job_id = ${jobId}`;
  await sql`DELETE FROM jobs WHERE id = ${jobId}`;
  
  return NextResponse.json({ success: true });
}
