import { neon } from '@neondatabase/serverless';
import { cookies } from 'next/headers';
import { NextResponse } from 'next/server';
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

export async function GET() {
  const user = await getUser();
  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  if (user.role !== 'employer') {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  const applications = await sql`
    SELECT
      a.id as application_id,
      a.match_score,
      j.id as job_id,
      j.title as job_title,
      j.location as job_location,
      a.status,
      u.id as seeker_id,
      u.name as seeker_name,
      u.email as seeker_email
    FROM applications a
    JOIN jobs j ON a.job_id = j.id
    JOIN users u ON a.seeker_id = u.id
    WHERE j.employer_id = ${user.id}
      AND j.is_active = true
    ORDER BY a.applied_at DESC
    LIMIT 50
  `;

  const jobIds = [...new Set(applications.map((row: any) => row.job_id))];
  const seekerIds = [...new Set(applications.map((row: any) => row.seeker_id))];

  const jobSkillsRows = jobIds.length > 0 ? await sql`
    SELECT js.job_id, s.name
    FROM job_skills js
    JOIN skills s ON js.skill_id = s.id
    WHERE js.job_id = ANY(${jobIds})
  ` : [];

  const candidateSkillsRows = seekerIds.length > 0 ? await sql`
    SELECT us.user_id, s.name
    FROM user_skills us
    JOIN skills s ON us.skill_id = s.id
    WHERE us.user_id = ANY(${seekerIds})
  ` : [];

  const jobSkillsMap: Record<number, string[]> = {};
  jobSkillsRows.forEach((row: any) => {
    jobSkillsMap[row.job_id] = [...(jobSkillsMap[row.job_id] || []), row.name];
  });

  const candidateSkillsMap: Record<number, string[]> = {};
  candidateSkillsRows.forEach((row: any) => {
    candidateSkillsMap[row.user_id] = [...(candidateSkillsMap[row.user_id] || []), row.name];
  });

  const recommendations = await Promise.all(applications.map(async (entry: any) => {
    const jobSkills = jobSkillsMap[entry.job_id] || [];
    const candidateSkills = candidateSkillsMap[entry.seeker_id] || [];
    const matchResult = await calculateMatch(candidateSkills, jobSkills);
    return {
      seeker_name: entry.seeker_name,
      seeker_email: entry.seeker_email,
      job_title: entry.job_title,
      job_location: entry.job_location,
      score: entry.match_score !== null ? Number(entry.match_score) : matchResult.score,
      matched_skills: matchResult.matched,
      missing_skills: matchResult.missing,
      status: entry.status,
    };
  }));

  recommendations.sort((a, b) => b.score - a.score);

  return NextResponse.json({ recommendations: recommendations.slice(0, 20) });
}
