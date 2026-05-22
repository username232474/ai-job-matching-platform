import { neon } from '@neondatabase/serverless';
import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import jwt from 'jsonwebtoken';
import { embeddings } from '@/lib/ai/embeddings';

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

// GET - List jobs
export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const search = searchParams.get('search') || '';
  const location = searchParams.get('location') || '';
  const type = searchParams.get('jobType') || '';
  
  let query = sql`SELECT j.*, u.name as company FROM jobs j JOIN users u ON j.employer_id = u.id WHERE j.is_active = true`;
  
  if (search) query = sql`${query} AND (j.title ILIKE ${`%${search}%`} OR j.description ILIKE ${`%${search}%`})`;
  if (location) query = sql`${query} AND j.location ILIKE ${`%${location}%`}`;
  if (type) query = sql`${query} AND j.job_type = ${type}`;
  
  query = sql`${query} ORDER BY j.created_at DESC LIMIT 20`;
  
  const jobs = await query;
  return NextResponse.json({ jobs });
}

// POST - Create job
export async function POST(req: Request) {
  const user = await getUser();
  if (!user || user.role !== 'employer') {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const body = await req.json();
  const { title, description, location, salaryMin, salaryMax, jobType, experienceLevel, requiredSkills } = body;

  if (!title || !description || !jobType) {
    return NextResponse.json({ error: 'Missing fields' }, { status: 400 });
  }

  const embedding = await embeddings.generate(`${title} ${description}`);
  const result = await sql`
    INSERT INTO jobs (employer_id, title, description, location, salary_min, salary_max, job_type, experience_level, embedding)
    VALUES (${user.id}, ${title}, ${description}, ${location}, ${salaryMin}, ${salaryMax}, ${jobType}, ${experienceLevel}, ${JSON.stringify(embedding)})
    RETURNING id
  `;
  
  const jobId = result[0].id;

  for (const skill of (requiredSkills || [])) {
    let skillRes = await sql`SELECT id FROM skills WHERE name ILIKE ${skill.name}`;
    let skillId;
    if (skillRes.length === 0) {
      const newSkill = await sql`INSERT INTO skills (name) VALUES (${skill.name}) RETURNING id`;
      skillId = newSkill[0].id;
    } else {
      skillId = skillRes[0].id;
    }
    await sql`INSERT INTO job_skills (job_id, skill_id, importance) VALUES (${jobId}, ${skillId}, ${skill.importance || 'must_have'})`;
  }

  return NextResponse.json({ success: true, jobId });
}
