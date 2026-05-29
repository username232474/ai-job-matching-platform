import { neon } from '@neondatabase/serverless';
import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import jwt from 'jsonwebtoken';
import { calculateMatch } from '@/lib/ai/matching';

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
  const user = await getUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  // Get user skills
  const userSkillsRes = await sql`
    SELECT s.name FROM user_skills us JOIN skills s ON us.skill_id = s.id WHERE us.user_id = ${user.id}
  `;
  const userSkills = userSkillsRes.map((r: any) => r.name);
  if (userSkills.length === 0) return NextResponse.json({ jobs: [] });

  // Get all active jobs
  const jobs = await sql`
    SELECT j.*, u.name as company FROM jobs j 
    JOIN users u ON j.employer_id = u.id 
    WHERE j.is_active = true 
    ORDER BY j.created_at DESC LIMIT 10
  `;

  // Calculate match scores
  const withScores = await Promise.all(jobs.map(async (job: any) => {
    const jobSkillsRes = await sql`
      SELECT s.name FROM job_skills js JOIN skills s ON js.skill_id = s.id WHERE js.job_id = ${job.id}
    `;
    const jobSkills = jobSkillsRes.map((r: any) => r.name);
    const match = await calculateMatch(userSkills, jobSkills);
    return { ...job, matchScore: match.score };
  }));

  withScores.sort((a, b) => b.matchScore - a.matchScore);
  
  return NextResponse.json({ jobs: withScores.slice(0, 5) });
}
