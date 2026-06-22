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

  // Read real emailVerified from users table
  const [userRow] = await sql`SELECT "emailVerified" FROM users WHERE id = ${user.id}`;
  const emailVerified = userRow?.emailVerified === true;

  if (user.role === 'employer') {
    // employer_profiles uses camelCase: "userId", "employerId"
    const emp = await sql`SELECT id FROM employer_profiles WHERE "userId" = ${user.id} LIMIT 1`;
    const epId = emp[0]?.id;
    let totalJobs = 0, totalApplications = 0;
    if (epId) {
      const jobs = await sql`SELECT id FROM jobs WHERE "employerId" = ${epId}`;
      totalJobs = jobs.length;
      if (jobs.length > 0) {
        const ids = jobs.map((j: { id: string }) => j.id);
        const apps = await sql`SELECT COUNT(*)::int as count FROM applications WHERE "jobId" = ANY(${ids})`;
        totalApplications = Number(apps[0]?.count ?? 0);
      }
    }
    return NextResponse.json({
      success: true,
      stats: { totalJobs, totalApplications, matchScore: 0, profileComplete: epId ? 100 : 40, emailVerified },
    });
  }

  // Job seeker stats — camelCase columns
  const [appRow]   = await sql`SELECT COUNT(*)::int as count FROM applications WHERE "jobSeekerId" = ${user.id}`;
  const [savedRow] = await sql`SELECT COUNT(*)::int as count FROM saved_jobs WHERE "jobSeekerId" = ${user.id}`;

  const profileRows = await sql`
    SELECT bio, location, "resumeUrl", "profileComplete"
    FROM job_seeker_profiles WHERE "userId" = ${user.id} LIMIT 1
  `;
  const profile = profileRows[0];

  // Skills count via profile join
  let skillsCount = 0;
  try {
    const jsp = await sql`SELECT id FROM job_seeker_profiles WHERE "userId" = ${user.id} LIMIT 1`;
    if (jsp[0]) {
      const [sc] = await sql`SELECT COUNT(*)::int as count FROM job_seeker_skills WHERE "jobSeekerId" = ${jsp[0].id}`;
      skillsCount = Number(sc?.count ?? 0);
    }
  } catch { skillsCount = 0; }

  // Experience count
  let expCount = 0;
  try {
    const jsp = await sql`SELECT id FROM job_seeker_profiles WHERE "userId" = ${user.id} LIMIT 1`;
    if (jsp[0]) {
      const [ec] = await sql`SELECT COUNT(*)::int as count FROM work_experiences WHERE "jobSeekerId" = ${jsp[0].id}`;
      expCount = Number(ec?.count ?? 0);
    }
  } catch { expCount = 0; }

  // Always recompute profileComplete from live data so it reflects skills added in onboarding
  let profileComplete = 20; // base for registration
  if (profile?.bio)        profileComplete += 15;
  if (profile?.location)   profileComplete += 10;
  if (profile?.resumeUrl)  profileComplete += 15;
  if (skillsCount >= 1)    profileComplete += 10;
  if (skillsCount >= 3)    profileComplete += 15;
  if (expCount > 0)        profileComplete += 15;
  profileComplete = Math.min(100, profileComplete);

  // Persist the computed value so the stored column stays in sync
  if (profile && profile.profileComplete !== profileComplete) {
    sql`UPDATE job_seeker_profiles SET "profileComplete" = ${profileComplete}, "updatedAt" = NOW() WHERE "userId" = ${user.id}`.catch(() => {});
  }
  return NextResponse.json({
    success: true,
    stats: {
      totalApplications: Number(appRow?.count ?? 0),
      savedJobs: Number(savedRow?.count ?? 0),
      skillsCount,
      profileComplete,
      matchScore: 0,
      totalJobs: 0,
      emailVerified,
      onboardingCompleted: profileComplete >= 60,
    },
  });
}
