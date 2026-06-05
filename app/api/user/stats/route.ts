export const runtime = 'nodejs';

import { neon } from '@neondatabase/serverless';
import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import jwt from 'jsonwebtoken';

const sql = neon(process.env.DATABASE_URL!);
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

  if (user.role === 'employer') {
    const emp = await sql`SELECT id FROM employer_profiles WHERE user_id = ${user.id} LIMIT 1`;
    const epId = emp[0]?.id;
    let totalJobs = 0, totalApplications = 0;
    if (epId) {
      const jobs = await sql`SELECT id FROM jobs WHERE employer_id = ${epId}`;
      totalJobs = jobs.length;
      if (jobs.length > 0) {
        const ids = jobs.map(j => j.id);
        const apps = await sql`SELECT COUNT(*)::int as count FROM applications WHERE job_id = ANY(${ids})`;
        totalApplications = Number(apps[0]?.count ?? 0);
      }
    }
    return NextResponse.json({ success: true, stats: { totalJobs, totalApplications, matchScore: 0, profileComplete: epId ? 100 : 40 } });
  }

  // Job seeker stats — use real column names
  const [appRow] = await sql`SELECT COUNT(*)::int as count FROM applications WHERE seeker_id = ${user.id}`;
  const [savedRow] = await sql`SELECT COUNT(*)::int as count FROM saved_jobs WHERE user_id = ${user.id}`;
  const [profile] = await sql`SELECT bio, location, resume_url FROM job_seeker_profiles WHERE user_id = ${user.id} LIMIT 1`;

  let profileComplete = 20;
  if (profile?.bio) profileComplete += 20;
  if (profile?.location) profileComplete += 15;
  if (profile?.resume_url) profileComplete += 25;
  profileComplete = Math.min(100, profileComplete);

  return NextResponse.json({
    success: true,
    stats: {
      totalApplications: Number(appRow?.count ?? 0),
      savedJobs: Number(savedRow?.count ?? 0),
      skillsCount: 0,
      profileComplete,
      matchScore: 0,
      totalJobs: 0,
      emailVerified: false,
      onboardingCompleted: false,
    },
  });
}
