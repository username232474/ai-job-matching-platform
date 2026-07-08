export const runtime = 'nodejs';

import { sql } from '@backend/lib/db/client';
import { NextResponse } from 'next/server';
import { getCurrentUser, requireRole } from '@backend/lib/auth/get-user';

export async function GET() {
  const user = requireRole(await getCurrentUser(), ['employer', 'admin']);
  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  // jobs."employerId" references employer_profiles.id — join through employer_profiles
  const epRows = await sql`
    SELECT id FROM employer_profiles WHERE "userId" = ${user.id} LIMIT 1
  `;
  if (!epRows.length) {
    return NextResponse.json({ candidates: [], pipeline: {} });
  }
  const employerProfileId = String(epRows[0].id);

  const rawCandidates = await sql`
    SELECT
      a.id             AS application_id,
      a.status,
      a."coverLetter"  AS cover_letter,
      a."appliedAt"    AS applied_at,
      a."jobSeekerId"  AS seeker_id,
      u.name           AS seeker_name,
      u.email          AS seeker_email,
      j.id             AS job_id,
      j.title          AS job_title,
      j.location       AS job_location
    FROM applications a
    JOIN jobs j    ON j.id = a."jobId"
    JOIN users u   ON u.id = a."jobSeekerId"
    WHERE j."employerId" = ${employerProfileId}
    ORDER BY a.match_score DESC NULLS LAST, a."appliedAt" ASC
  `;

  const seekerIds = [...new Set(rawCandidates.map(row => String(row.seeker_id)))];

  const skillsRows = seekerIds.length > 0 ? await sql`
    SELECT jsp."userId" AS seeker_id, s.name
    FROM job_seeker_skills jss
    JOIN job_seeker_profiles jsp ON jsp.id = jss."jobSeekerId"
    JOIN skills s ON jss."skillId" = s.id
    WHERE jsp."userId" = ANY(${seekerIds})
  ` : [];

  const skillMap: Record<string, string[]> = {};
  skillsRows.forEach(row => {
    const key = String(row.seeker_id);
    skillMap[key] = [...(skillMap[key] || []), String(row.name)];
  });

  const pipeline: Record<string, number> = {};
  rawCandidates.forEach(row => {
    const key = String(row.status || 'applied');
    pipeline[key] = (pipeline[key] || 0) + 1;
  });

  const candidates = rawCandidates.map(row => ({
    applicationId: String(row.application_id),
    status: row.status,
    appliedAt: row.applied_at,
    seekerId: String(row.seeker_id),
    seekerName: row.seeker_name,
    seekerEmail: row.seeker_email,
    jobId: String(row.job_id),
    jobTitle: row.job_title,
    jobLocation: row.job_location,
    skills: skillMap[String(row.seeker_id)] || [],
  }));

  return NextResponse.json({ candidates, pipeline });
}
