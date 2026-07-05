import { sql } from '@backend/lib/db/client';
import { cookies } from 'next/headers';
import { NextResponse } from 'next/server';
import jwt from 'jsonwebtoken';

const SECRET = process.env.JWT_SECRET || 'secret';

async function getUser() {
  const token = (await cookies()).get('auth_token')?.value;
  if (!token) return null;
  try { return jwt.verify(token, SECRET) as { id: string; role: string }; }
  catch { return null; }
}

export async function GET() {
  const user = await getUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  if (user.role !== 'employer' && user.role !== 'admin') {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  // Resolve employer profile — jobs.employerId = employer_profiles.id, not users.id
  const epRows = await sql`SELECT id FROM employer_profiles WHERE "userId" = ${user.id} LIMIT 1`;
  if (!epRows.length) return NextResponse.json({ candidates: [] });
  const employerProfileId = String(epRows[0].id);

  const rawApplications = await sql`
    SELECT
      a.id            AS application_id,
      a.status,
      a.appliedAt,
      a.jobSeekerId AS "jobSeekerId",
      u.name          AS seeker_name,
      u.email         AS seeker_email,
      j.id            AS "jobId",
      j.title         AS job_title,
      j.location      AS job_location
    FROM applications a
    JOIN jobs j  ON j.id  = a."jobId"
    JOIN users u ON u.id  = a.jobSeekerId
    WHERE j."employerId" = ${employerProfileId}
    ORDER BY a.appliedAt DESC
    LIMIT 50
  `;

  const seekerIds = [...new Set(rawApplications.map((r: any) => String(r.jobSeekerId)))];

  const skillsRows = seekerIds.length > 0 ? await sql`
    SELECT jsp."userId" AS "jobSeekerId", s.name
    FROM job_seeker_skills jss
    JOIN job_seeker_profiles jsp ON jsp.id = jss."jobSeekerId"
    JOIN skills s ON s.id = jss."skillId"
    WHERE jsp."userId" = ANY(${seekerIds})
  ` : [];

  const skillMap: Record<string, string[]> = {};
  skillsRows.forEach((r: any) => {
    const k = String(r.jobSeekerId);
    skillMap[k] = [...(skillMap[k] ?? []), r.name];
  });

  const candidates = rawApplications.map((r: any) => ({
    application_id: r.application_id,
    status:         r.status,
    match_score:    null, // computed by AI — not stored yet
    "appliedAt":     r.appliedAt,
    "jobSeekerId":      r.jobSeekerId,
    seeker_name:    r.seeker_name,
    seeker_email:   r.seeker_email,
    "jobId":         r.jobId,
    job_title:      r.job_title,
    job_location:   r.job_location,
    skills:         skillMap[String(r.jobSeekerId)] ?? [],
  }));

  return NextResponse.json({ candidates });
}
