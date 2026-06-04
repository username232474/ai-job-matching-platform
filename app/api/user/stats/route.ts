import { neon } from '@neondatabase/serverless';
import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import jwt from 'jsonwebtoken';
import { embeddingFromJson } from '@backend/lib/matching/embeddings';
import { cosineSimilarity, toMatchScore } from '@backend/lib/matching/similarity';

const sql = neon(process.env.DATABASE_URL!);
const SECRET = process.env.JWT_SECRET || 'secret';

async function getUser() {
  const token = (await cookies()).get('auth_token')?.value;
  if (!token) return null;
  try {
    return jwt.verify(token, SECRET) as { id: string; role: string };
  } catch {
    return null;
  }
}

export async function GET() {
  const user = await getUser();
  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  if (user.role === 'employer') {
    const emp = await sql`
      SELECT id FROM employer_profiles WHERE "userId" = ${user.id} LIMIT 1
    `;
    const employerProfileId = emp[0]?.id;
    let totalJobs = 0;
    let totalApplications = 0;

    if (employerProfileId) {
      const jobs = await sql`
        SELECT id FROM jobs WHERE "employerId" = ${employerProfileId}
      `;
      totalJobs = jobs.length;
      if (jobs.length > 0) {
        const jobIds = jobs.map((j) => String(j.id));
        const apps = await sql`
          SELECT COUNT(*)::int as count FROM applications WHERE "jobId" = ANY(${jobIds}::text[])
        `;
        totalApplications = Number(apps[0]?.count ?? 0);
      }
    }

    return NextResponse.json({
      success: true,
      stats: {
        totalJobs,
        totalApplications,
        matchScore: 0,
        profileComplete: employerProfileId ? 100 : 40,
      },
    });
  }

  // Job seeker — real metrics for dashboard
  const applications = await sql`
    SELECT COUNT(*)::int as count FROM applications WHERE "jobSeekerId" = ${user.id}
  `;
  const saved = await sql`
    SELECT COUNT(*)::int as count FROM saved_jobs WHERE "jobSeekerId" = ${user.id}
  `;
  const skills = await sql`
    SELECT COUNT(*)::int as count
    FROM job_seeker_skills jss
    JOIN job_seeker_profiles jsp ON jsp.id = jss."jobSeekerId"
    WHERE jsp."userId" = ${user.id}
  `;

  const profile = await sql`
    SELECT bio, location, "resumeUrl", "resumeJson", "profileEmbedding"
    FROM job_seeker_profiles WHERE "userId" = ${user.id} LIMIT 1
  `;
  const userRow = await sql`
    SELECT "emailVerified", "onboardingCompleted" FROM users WHERE id = ${user.id} LIMIT 1
  `;
  const p = profile[0];
  let profileComplete = 0;
  if (p?.bio) profileComplete += 20;
  if (p?.location) profileComplete += 15;
  if (p?.resumeUrl || p?.resumeJson) profileComplete += 25;
  if (Number(skills[0]?.count ?? 0) >= 3) profileComplete += 25;
  if (p?.profileEmbedding) profileComplete += 15;
  profileComplete = Math.min(100, profileComplete);

  let matchScore = 0;
  const profileEmb = embeddingFromJson(p?.profileEmbedding as string | null);
  if (profileEmb) {
    const topJobs = await sql`
      SELECT "jobEmbedding" FROM jobs
      WHERE "isActive" = true AND "jobEmbedding" IS NOT NULL
      LIMIT 20
    `;
    let best = 0;
    for (const row of topJobs) {
      const jobEmb = embeddingFromJson(row.jobEmbedding as string);
      if (jobEmb) {
        best = Math.max(best, cosineSimilarity(profileEmb, jobEmb));
      }
    }
    matchScore = toMatchScore(best);
  }

  return NextResponse.json({
    success: true,
    stats: {
      totalApplications: Number(applications[0]?.count ?? 0),
      savedJobs: Number(saved[0]?.count ?? 0),
      skillsCount: Number(skills[0]?.count ?? 0),
      profileComplete,
      matchScore,
      totalJobs: 0,
      emailVerified: userRow[0]?.emailVerified ?? false,
      onboardingCompleted: Boolean(userRow[0]?.onboardingCompleted ?? false),
    },
  });
}
