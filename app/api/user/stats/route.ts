import { neon } from '@neondatabase/serverless';
import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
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

  let stats = {
    totalJobs: 0,
    totalApplications: 0,
    matchScore: 95,
    profileComplete: 0,
  };

  if (user.role === 'employer') {
    // Get employer's job stats
    const jobs = await sql`
      SELECT id FROM jobs WHERE "employerId" = ${user.id}
    `;
    stats.totalJobs = jobs.length;

    // Get applications for employer's jobs
    if (jobs.length > 0) {
      const jobIds = jobs.map((j: any) => j.id).join(',');
      const apps = await sql`
        SELECT COUNT(*) FROM applications WHERE "jobId" IN (${jobIds})
      `;
      stats.totalApplications = parseInt(apps[0]?.count || '0');
    }
  } else {
    // Get job seeker stats
    const applications = await sql`
      SELECT COUNT(*) FROM applications WHERE "jobSeekerId" = ${user.id}
    `;
    stats.totalApplications = parseInt(applications[0]?.count || '0');

    // Get profile completion
    const profile = await sql`
      SELECT bio, location, "resumeUrl" FROM job_seeker_profiles WHERE "userId" = ${user.id}
    `;
    let complete = 0;
    if (profile[0]?.bio) complete += 33;
    if (profile[0]?.location) complete += 33;
    if (profile[0]?.resumeUrl) complete += 34;
    stats.profileComplete = complete;
  }

  return NextResponse.json({ success: true, stats });
}
