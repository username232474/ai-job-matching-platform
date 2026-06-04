import { neon } from '@neondatabase/serverless';
import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import jwt from 'jsonwebtoken';
import { calculateMatch } from '@backend/lib/ai/matching';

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

export async function GET(req: Request) {
  const user = await getUser();
  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { searchParams } = new URL(req.url);
  const jobId = parseInt(searchParams.get('jobId') || '0');

  // Get job skills
  const jobSkillsRes = await sql`
    SELECT s.name FROM job_skills js JOIN skills s ON js."skillId" = s.id WHERE js."jobId" = ${jobId}
  `;
  
  // Get user skills
  const userSkillsRes = await sql`
    SELECT s.name FROM job_seeker_skills us JOIN skills s ON us."skillId" = s.id WHERE us."jobSeekerId" = ${user.id}
  `;
  
  // Get experience
  const jobRes = await sql`SELECT "experienceLevel" FROM jobs WHERE id = ${jobId}`;
  const userExpRes = await sql`
    SELECT "yearsOfExperience" FROM job_seeker_skills WHERE "jobSeekerId" = ${user.id} ORDER BY "yearsOfExperience" DESC LIMIT 1
  `;
  
  const jobSkills = jobSkillsRes.map((r: any) => r.name);
  const userSkills = userSkillsRes.map((r: any) => r.name);
  
  const expLevels: Record<string, number> = { Entry: 0, Junior: 1, 'Mid-Level': 3, Senior: 5, Lead: 7 };
  const jobExp = expLevels[jobRes[0]?.experienceLevel] || 0;
  const userExp = userExpRes[0]?.yearsOfExperience || 0;
  
  const match = await calculateMatch(userSkills, jobSkills, userExp, jobExp);
  
  return NextResponse.json({ match });
}
