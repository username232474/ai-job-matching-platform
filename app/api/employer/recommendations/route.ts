export const runtime = 'nodejs';

import { sql } from '@backend/lib/db/client';
import { NextResponse } from 'next/server';
import { getCurrentUser, requireRole } from '@backend/lib/auth/get-user';
import { calculateMatch } from '@backend/lib/ai/matching';

export async function GET() {
  const user = requireRole(await getCurrentUser(), ['employer', 'admin']);
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  // Resolve employer profile — jobs.employerId = employer_profiles.id, not users.id
  const epRows = await sql`
    SELECT id FROM employer_profiles WHERE "userId" = ${user.id} LIMIT 1
  `;
  if (!epRows.length) return NextResponse.json({ recommendations: [] });
  const employerProfileId = String(epRows[0].id);

  const applications = await sql`
    SELECT
      a.id              AS application_id,
      j.id              AS job_id,
      j.title           AS job_title,
      j.location        AS job_location,
      a.status,
      a."jobSeekerId"   AS seeker_id,
      u.name            AS seeker_name,
      u.email           AS seeker_email
    FROM applications a
    JOIN jobs j  ON j.id = a."jobId"
    JOIN users u ON u.id = a."jobSeekerId"
    WHERE j."employerId" = ${employerProfileId}
      AND j."isActive" = true
    ORDER BY a."appliedAt" DESC
    LIMIT 50
  `;

  const jobIds = [...new Set(applications.map(row => String(row.job_id)))];
  const seekerIds = [...new Set(applications.map(row => String(row.seeker_id)))];

  const jobSkillsRows = jobIds.length > 0 ? await sql`
    SELECT js."jobId" AS job_id, s.name
    FROM job_skills js
    JOIN skills s ON js."skillId" = s.id
    WHERE js."jobId" = ANY(${jobIds})
  ` : [];

  const candidateSkillsRows = seekerIds.length > 0 ? await sql`
    SELECT jsp."userId" AS seeker_id, s.name
    FROM job_seeker_skills jss
    JOIN job_seeker_profiles jsp ON jsp.id = jss."jobSeekerId"
    JOIN skills s ON s.id = jss."skillId"
    WHERE jsp."userId" = ANY(${seekerIds})
  ` : [];

  const jobSkillsMap: Record<string, string[]> = {};
  jobSkillsRows.forEach(row => {
    const k = String(row.job_id);
    jobSkillsMap[k] = [...(jobSkillsMap[k] ?? []), String(row.name)];
  });

  const candidateSkillsMap: Record<string, string[]> = {};
  candidateSkillsRows.forEach(row => {
    const k = String(row.seeker_id);
    candidateSkillsMap[k] = [...(candidateSkillsMap[k] ?? []), String(row.name)];
  });

  const recommendations = await Promise.all(applications.map(async entry => {
    const jobSkills = jobSkillsMap[String(entry.job_id)] ?? [];
    const candidateSkills = candidateSkillsMap[String(entry.seeker_id)] ?? [];
    const matchResult = await calculateMatch(candidateSkills, jobSkills);
    return {
      seekerName: entry.seeker_name,
      seekerEmail: entry.seeker_email,
      jobTitle: entry.job_title,
      jobLocation: entry.job_location,
      score: matchResult.score,
      matchedSkills: matchResult.matched,
      missingSkills: matchResult.missing,
      status: entry.status,
    };
  }));

  recommendations.sort((a, b) => b.score - a.score);

  return NextResponse.json({ recommendations: recommendations.slice(0, 20) });
}
