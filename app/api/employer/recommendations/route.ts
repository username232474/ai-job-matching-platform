import { sql } from '@backend/lib/db/client';
import { cookies } from 'next/headers';
import { NextResponse } from 'next/server';
import jwt from 'jsonwebtoken';
import { calculateMatch } from '@backend/lib/ai/matching';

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
  if (user.role !== 'employer' && user.role !== 'admin') {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  // Resolve employer profile — jobs.employerId = employer_profiles.id, not users.id
  const epRows = await sql`SELECT id FROM employer_profiles WHERE "userId" = ${user.id} LIMIT 1`;
  if (!epRows.length) return NextResponse.json({ recommendations: [] });
  const employerProfileId = String(epRows[0].id);

  const applications = await sql`
    SELECT
      a.id            AS application_id,
      j.id            AS "jobId",
      j.title         AS job_title,
      j.location      AS job_location,
      a.status,
      a.jobSeekerId AS "jobSeekerId",
      u.name          AS seeker_name,
      u.email         AS seeker_email
    FROM applications a
    JOIN jobs j  ON j.id = a."jobId"
    JOIN users u ON u.id = a.jobSeekerId
    WHERE j."employerId" = ${employerProfileId}
      AND j."isActive" = true
    ORDER BY a.appliedAt DESC
    LIMIT 50
  `;

  const jobIds = [...new Set(applications.map((row: any) => String(row."jobId")))];
  const seekerIds = [...new Set(applications.map((row: any) => String(row."jobSeekerId")))];

  const jobSkillsRows = jobIds.length > 0 ? await sql`
    SELECT js."jobId", s.name
    FROM job_skills js
    JOIN skills s ON js."skillId" = s.id
    WHERE js."jobId" = ANY(${jobIds})
  ` : [];

  const candidateSkillsRows = seekerIds.length > 0 ? await sql`
    SELECT jsp."userId" AS "jobSeekerId", s.name
    FROM job_seeker_skills jss
    JOIN job_seeker_profiles jsp ON jsp.id = jss."jobSeekerId"
    JOIN skills s ON s.id = jss."skillId"
    WHERE jsp."userId" = ANY(${seekerIds})
  ` : [];

  const jobSkillsMap: Record<string, string[]> = {};
  jobSkillsRows.forEach((row: any) => {
    const k = String(row.jobId);
    jobSkillsMap[k] = [...(jobSkillsMap[k] ?? []), row.name];
  });

  const candidateSkillsMap: Record<string, string[]> = {};
  candidateSkillsRows.forEach((row: any) => {
    const k = String(row."jobSeekerId");
    candidateSkillsMap[k] = [...(candidateSkillsMap[k] ?? []), row.name];
  });

  const recommendations = await Promise.all(applications.map(async (entry: any) => {
    const jobSkills = jobSkillsMap[String(entry."jobId")] ?? [];
    const candidateSkills = candidateSkillsMap[String(entry."jobSeekerId")] ?? [];
    const matchResult = await calculateMatch(candidateSkills, jobSkills);
    return {
      seeker_name: entry.seeker_name,
      seeker_email: entry.seeker_email,
      job_title: entry.job_title,
      job_location: entry.job_location,
      score: matchResult.score,
      matched_skills: matchResult.matched,
      missing_skills: matchResult.missing,
      status: entry.status,
    };
  }));

  recommendations.sort((a, b) => b.score - a.score);

  return NextResponse.json({ recommendations: recommendations.slice(0, 20) });
}
