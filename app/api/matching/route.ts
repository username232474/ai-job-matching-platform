export const runtime = 'nodejs';

import { neon } from '@neondatabase/serverless';
import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import jwt from 'jsonwebtoken';

const sql = neon(process.env.DATABASE_URL!);
const SECRET = process.env.JWT_SECRET || 'secret';

async function getUser() {
  const token = (await cookies()).get('auth_token')?.value;
  if (!token) return null;
  try { return jwt.verify(token, SECRET) as { id: string; role: string }; }
  catch { return null; }
}

export async function GET(req: Request) {
  const user = await getUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { searchParams } = new URL(req.url);
  const jobId = searchParams.get('jobId');
  if (!jobId) return NextResponse.json({ error: 'jobId required' }, { status: 400 });

  // Job skills (from job_skills + skills tables)
  const jobSkillsRes = await sql`
    SELECT s.name FROM job_skills js
    JOIN skills s ON js.skill_id = s.id
    WHERE js.job_id = ${jobId}
  `;

  // User skills via user_skills join table (not job_seeker_skills)
  const userSkillsRes = await sql`
    SELECT s.name FROM user_skills us
    JOIN skills s ON us.skill_id = s.id
    WHERE us.user_id = ${user.id}
  `.catch(() => []);

  const jobSkills = jobSkillsRes.map((r: any) => String(r.name).toLowerCase());
  const userSkills = userSkillsRes.map((r: any) => String(r.name).toLowerCase());

  const matched = jobSkills.filter(s => userSkills.includes(s));
  const matchPct = jobSkills.length > 0
    ? Math.round((matched.length / jobSkills.length) * 100)
    : 0;

  return NextResponse.json({
    match: {
      score: matchPct,
      matchingSkills: matched,
      missingSkills: jobSkills.filter(s => !userSkills.includes(s)),
    }
  });
}
