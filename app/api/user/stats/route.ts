export const runtime = 'nodejs';

import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import jwt from 'jsonwebtoken';
import { sql } from '@backend/lib/db/client';
import { computeMatchScore } from '@backend/lib/jobs/service';

const SECRET = process.env.JWT_SECRET || 'secret';

async function getUser() {
  const token = (await cookies()).get('auth_token')?.value;
  if (!token) return null;
  try { return jwt.verify(token, SECRET) as { id: string; role: string }; }
  catch { return null; }
}

async function getBestMatchScore(userId: string): Promise<number> {
  try {
    const activeJobs = await sql`
      SELECT id FROM jobs WHERE "isActive" = true ORDER BY "createdAt" DESC LIMIT 20
    `;
    if (!activeJobs.length) return 0;

    let best = 0;
    for (const job of activeJobs) {
      const score = await computeMatchScore(userId, String(job.id));
      if (score > best) best = score;
    }
    return best;
  } catch {
    return 0;
  }
}

export async function GET() {
  const user = await getUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const [userRow] = await sql`SELECT "emailVerified" FROM users WHERE id = ${user.id}`;
  const emailVerified = userRow?.emailVerified === true;

  if (user.role === 'employer' || user.role === 'admin') {
    const emp = await sql`SELECT id FROM employer_profiles WHERE "userId" = ${user.id} LIMIT 1`;
    const epId = emp[0]?.id;
    let totalJobs = 0, totalApplications = 0;
    if (epId) {
      const jobs = await sql`SELECT id FROM jobs WHERE "employerId" = ${epId}`;
      totalJobs = jobs.length;
      if (jobs.length > 0) {
        const ids = jobs.map((j: Record<string, unknown>) => j.id);
        const [apps] = await sql`SELECT COUNT(*)::int as count FROM applications WHERE "jobId" = ANY(${ids})`;
        totalApplications = Number(apps?.count ?? 0);
      }
    }
    return NextResponse.json({
      success: true,
      stats: { totalJobs, totalApplications, matchScore: 0, profileComplete: epId ? 100 : 40, emailVerified },
    });
  }

  const [appRow]   = await sql`SELECT COUNT(*)::int as count FROM applications WHERE "jobSeekerId" = ${user.id}`.catch(() => [{ count: 0 }]);
  const [savedRow] = await sql`SELECT COUNT(*)::int as count FROM saved_jobs WHERE "jobSeekerId" = ${user.id}`.catch(() => [{ count: 0 }]);

  const profileRows = await sql`
    SELECT bio, location, "resumeUrl", "profileComplete"
    FROM job_seeker_profiles WHERE "userId" = ${user.id} LIMIT 1
  `;
  const profile = profileRows[0];

  let skillsCount = 0;
  try {
    const [jsp] = await sql`SELECT id FROM job_seeker_profiles WHERE "userId" = ${user.id} LIMIT 1`;
    if (jsp) {
      const [sc] = await sql`SELECT COUNT(*)::int as count FROM job_seeker_skills WHERE "jobSeekerId" = ${jsp.id}`;
      skillsCount = Number(sc?.count ?? 0);
    }
  } catch { skillsCount = 0; }

  let expCount = 0;
  try {
    const [ec] = await sql`
      SELECT COUNT(*)::int as count FROM work_experiences we
      JOIN job_seeker_profiles jsp ON jsp.id = we."jobSeekerId"
      WHERE jsp."userId" = ${user.id}
    `;
    expCount = Number(ec?.count ?? 0);
  } catch { expCount = 0; }

  let profileComplete = 20;
  if (profile?.bio)          profileComplete += 15;
  if (profile?.location)     profileComplete += 10;
  if (profile?.resumeUrl)    profileComplete += 20;
  if (skillsCount >= 1)      profileComplete += 5;
  if (skillsCount >= 3)      profileComplete += 5;
  profileComplete = Math.min(100, profileComplete);

  if (profile && profile.profileComplete !== profileComplete) {
    sql`UPDATE job_seeker_profiles SET "profileComplete" = ${profileComplete}, "updatedAt" = NOW() WHERE "userId" = ${user.id}`.catch(() => {});
  }

  const matchScore = skillsCount > 0 ? await getBestMatchScore(user.id) : 0;

  return NextResponse.json({
    success: true,
    stats: {
      totalApplications: Number(appRow?.count ?? 0),
      savedJobs:         Number(savedRow?.count ?? 0),
      skillsCount,
      profileComplete,
      matchScore,
      totalJobs: 0,
      emailVerified,
      onboardingCompleted: profileComplete >= 60,
    },
  });
}
