import { neon } from '@neondatabase/serverless';
import { cookies } from 'next/headers';
import { NextResponse } from 'next/server';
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
  const user = await getUser();
  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  if (user.role !== 'employer') {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  const rawCandidates = await sql`
    SELECT
      a.id as application_id,
      a.status,
      a.match_score,
      a.cover_letter,
      a.applied_at,
      u.id as seeker_id,
      u.name as seeker_name,
      u.email as seeker_email,
      j.id as job_id,
      j.title as job_title,
      j.location as job_location
    FROM applications a
    JOIN jobs j ON a.job_id = j.id
    JOIN users u ON a.seeker_id = u.id
    WHERE j.employer_id = ${user.id}
    ORDER BY a.applied_at DESC
  `;

  const seekerIds = [...new Set(rawCandidates.map((row: any) => row.seeker_id))];
  const skillsRows = seekerIds.length > 0 ? await sql`
    SELECT us.user_id, s.name
    FROM user_skills us
    JOIN skills s ON us.skill_id = s.id
    WHERE us.user_id = ANY(${seekerIds})
  ` : [];

  const skillMap: Record<number, string[]> = {};
  skillsRows.forEach((row: any) => {
    skillMap[row.user_id] = [...(skillMap[row.user_id] || []), row.name];
  });

  const pipeline: Record<string, number> = {};
  rawCandidates.forEach((row: any) => {
    const key = row.status || 'unknown';
    pipeline[key] = (pipeline[key] || 0) + 1;
  });

  const candidates = rawCandidates.map((row: any) => ({
    application_id: row.application_id,
    status: row.status,
    match_score: row.match_score !== null ? Number(row.match_score) : null,
    applied_at: row.applied_at,
    seeker_id: row.seeker_id,
    seeker_name: row.seeker_name,
    seeker_email: row.seeker_email,
    job_id: row.job_id,
    job_title: row.job_title,
    job_location: row.job_location,
    skills: skillMap[row.seeker_id] || [],
  }));

  return NextResponse.json({ candidates, pipeline });
}
