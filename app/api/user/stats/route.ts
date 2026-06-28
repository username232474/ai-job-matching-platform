export const runtime = 'nodejs';

import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import jwt from 'jsonwebtoken';
import { sql } from '@backend/lib/db/client';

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

  // DB uses snake_case: email_verified
  const [userRow] = await sql`SELECT email_verified FROM users WHERE id = ${user.id}`;
  const emailVerified = userRow?.email_verified === true;

  if (user.role === 'employer') {
    // employer_profiles: user_id (snake_case)
    const emp = await sql`SELECT id FROM employer_profiles WHERE user_id = ${user.id} LIMIT 1`;
    const epId = emp[0]?.id;
    let totalJobs = 0, totalApplications = 0;
    if (epId) {
      // jobs: employer_id (snake_case)
      const jobs = await sql`SELECT id FROM jobs WHERE employer_id = ${epId}`;
      totalJobs = jobs.length;
      if (jobs.length > 0) {
        const ids = jobs.map((j: Record<string, unknown>) => j.id);
        const [apps] = await sql`SELECT COUNT(*)::int as count FROM applications WHERE job_id = ANY(${ids})`;
        totalApplications = Number(apps?.count ?? 0);
      }
    }
    return NextResponse.json({
      success: true,
      stats: { totalJobs, totalApplications, matchScore: 0, profileComplete: epId ? 100 : 40, emailVerified },
    });
  }

  // Job seeker stats — all snake_case
  const [appRow]   = await sql`SELECT COUNT(*)::int as count FROM applications WHERE job_seeker_id = ${user.id}`.catch(() => [{ count: 0 }]);
  const [savedRow] = await sql`SELECT COUNT(*)::int as count FROM saved_jobs WHERE job_seeker_id = ${user.id}`.catch(() => [{ count: 0 }]);

  const profileRows = await sql`
    SELECT bio, location, resume_url AS "resumeUrl", profile_complete AS "profileComplete"
    FROM job_seeker_profiles WHERE user_id = ${user.id} LIMIT 1
  `;
  const profile = profileRows[0];

  let skillsCount = 0;
  try {
    const [jsp] = await sql`SELECT id FROM job_seeker_profiles WHERE user_id = ${user.id} LIMIT 1`;
    if (jsp) {
      const [sc] = await sql`SELECT COUNT(*)::int as count FROM job_seeker_skills WHERE job_seeker_id = ${jsp.id}`;
      skillsCount = Number(sc?.count ?? 0);
    }
  } catch { skillsCount = 0; }

  let expCount = 0;
  try {
    const [ec] = await sql`SELECT COUNT(*)::int as count FROM work_experiences WHERE user_id = ${user.id}`;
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
    sql`UPDATE job_seeker_profiles SET profile_complete = ${profileComplete}, updated_at = NOW() WHERE user_id = ${user.id}`.catch(() => {});
  }

  return NextResponse.json({
    success: true,
    stats: {
      totalApplications: Number(appRow?.count ?? 0),
      savedJobs:         Number(savedRow?.count ?? 0),
      skillsCount,
      profileComplete,
      matchScore: 0,
      totalJobs: 0,
      emailVerified,
      onboardingCompleted: profileComplete >= 60,
    },
  });
}
