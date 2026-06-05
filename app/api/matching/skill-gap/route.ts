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

export async function POST(req: Request) {
  const user = await getUser();
  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { jobId } = await req.json();

  // Get job details
  const jobRes = await sql`SELECT title FROM jobs WHERE id = ${jobId}`;
  
  // Get skills
  const jobSkillsRes = await sql`
    SELECT s.name FROM job_skills js JOIN skills s ON js.skill_id = s.id WHERE js.job_id = ${jobId}
  `;
  const userSkillsRes = await sql`
    SELECT s.name FROM job_seeker_skills us JOIN skills s ON us.skill_id = s.id WHERE us.job_seeker_id = ${user.id}
  `;
  
  const jobSkills = jobSkillsRes.map((r: any) => r.name);
  const userSkills = userSkillsRes.map((r: any) => r.name);
  
  const match = await calculateMatch(userSkills, jobSkills);
  
  const resources = match.missing.map(skill => ({
    skill,
    courses: [
      { platform: 'Coursera', url: `https://coursera.org/search?query=${encodeURIComponent(skill)}` },
      { platform: 'Udemy', url: `https://udemy.com/courses/search/?q=${encodeURIComponent(skill)}` }
    ]
  }));
  
  return NextResponse.json({
    gap: {
      jobTitle: jobRes[0]?.title,
      score: match.score,
      matched: match.matched,
      missing: match.missing,
      partial: match.partial,
      resources,
      tips: match.tips
    }
  });
}
