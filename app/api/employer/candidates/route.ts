import { sql } from '@backend/lib/db/client';
import { cookies } from 'next/headers';
import { NextResponse } from 'next/server';
import jwt from 'jsonwebtoken';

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
  if (user.role !== 'employer' && user.role !== 'admin') {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  // jobs."employerId" references employer_profiles.id — must join through employer_profiles
  const epRows = await sql`SELECT id FROM employer_profiles WHERE "userId" = ${user.id} LIMIT 1`;
  if (!epRows.length) {
    return NextResponse.json({ candidates: [], pipeline: {} });
  }
  const employerProfileId = String(epRows[0].id);

  const rawCandidates = await sql`
    SELECT
      a.id as application_id,
      a.status,
      a.coverLetter,
      a.appliedAt,
      a.jobSeekerId as "jobSeekerId",
      u.name as seeker_name,
      u.email as seeker_email,
      j.id as "jobId",
      j.title as job_title,
      j.location as job_location
    FROM applications a
    JOIN jobs j ON a."jobId" = j.id
    JOIN users u ON a.jobSeekerId = u.id
    WHERE j."employerId" = ${employerProfileId}
    ORDER BY a.appliedAt DESC
  `;

  const seekerIds = [...new Set(rawCandidates.map((row: any) => String(row."jobSeekerId")))];
  const skillsRows = seekerIds.length > 0 ? await sql`
    SELECT jsp."userId" as "jobSeekerId", s.name
    FROM job_seeker_skills jss
    JOIN job_seeker_profiles jsp ON jsp.id = jss."jobSeekerId"
    JOIN skills s ON jss."skillId" = s.id
    WHERE jsp."userId" = ANY(${seekerIds})
  ` : [];

  const skillMap: Record<string, string[]> = {};
  skillsRows.forEach((row: any) => {
    const key = String(row."jobSeekerId");
    skillMap[key] = [...(skillMap[key] || []), row.name];
  });

  const pipeline: Record<string, number> = {};
  rawCandidates.forEach((row: any) => {
    const key = row.status || 'applied';
    pipeline[key] = (pipeline[key] || 0) + 1;
  });

  const candidates = rawCandidates.map((row: any) => ({
    application_id: row.application_id,
    status: row.status,
    "appliedAt": row.appliedAt,
    "jobSeekerId": row."jobSeekerId",
    seeker_name: row.seeker_name,
    seeker_email: row.seeker_email,
    "jobId": row."jobId",
    job_title: row.job_title,
    job_location: row.job_location,
    skills: skillMap[String(row."jobSeekerId")] || [],
  }));

  return NextResponse.json({ candidates, pipeline });
}
