import { neon } from '@neondatabase/serverless';
import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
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
  // Initialize inside handler — avoids cold-start fetch failed errors
  const sql = neon(process.env.DATABASE_URL!);

  try {
    const user = await getUser();
    if (!user || user.role !== 'employer') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Get employer profile id
    const empProfileRows = await sql`
      SELECT id FROM employer_profiles WHERE "userId" = ${user.id}
    `;
    const employerId = user.id; // jobs use employer_id = user id directly

    // Get all jobs for this employer
    const jobs = await sql`
      SELECT id, title, created_at, is_active
      FROM jobs
      WHERE employer_id = ${employerId}
    `;

    if (jobs.length === 0) {
      return NextResponse.json({
        success: true,
        analytics: {
          activeJobs: 0,
          totalApplications: 0,
          averageMatch: 0,
          avgTimeToHireDays: 0,
          pipeline: { applied: 0, reviewed: 0, shortlisted: 0, hired: 0, rejected: 0 },
          topJobs: [],
        },
      });
    }

    const jobIds = jobs.map((j) => j.id);

    // Get all applications for these jobs
    const applications = await sql`
      SELECT a.id, a.job_id, a.status, a.match_score, a.applied_at, a.updated_at, j.title as job_title
      FROM applications a
      JOIN jobs j ON a.job_id = j.id
      WHERE j.employer_id = ${employerId}
    `;

    const activeJobs = jobs.filter((j) => j.is_active).length;
    const totalApplications = applications.length;

    const avgMatchScore =
      applications.length > 0
        ? applications.reduce((sum, a) => sum + (parseFloat(String(a.match_score)) || 0), 0) /
          applications.length
        : 0;

    const pipeline = {
      applied: applications.filter((a) => a.status === 'applied').length,
      reviewed: applications.filter((a) => a.status === 'reviewed').length,
      shortlisted: applications.filter((a) => a.status === 'shortlisted').length,
      hired: applications.filter((a) => a.status === 'hired').length,
      rejected: applications.filter((a) => a.status === 'rejected').length,
    };

    const hiredApps = applications.filter((a) => a.status === 'hired');
    const avgTimeToHireDays =
      hiredApps.length > 0
        ? hiredApps.reduce((sum, a) => {
            const days = Math.ceil(
              (new Date(a.updated_at).getTime() - new Date(a.applied_at).getTime()) /
                (1000 * 60 * 60 * 24),
            );
            return sum + Math.max(0, days);
          }, 0) / hiredApps.length
        : 0;

    const topJobs = jobs
      .map((job) => {
        const jobApps = applications.filter((a) => a.job_id === job.id);
        const avgMatch =
          jobApps.length > 0
            ? jobApps.reduce((s, a) => s + (parseFloat(String(a.match_score)) || 0), 0) /
              jobApps.length
            : null;
        return {
          id: job.id,
          title: job.title,
          application_count: jobApps.length,
          avg_match: avgMatch,
        };
      })
      .sort((a, b) => b.application_count - a.application_count)
      .slice(0, 5);

    return NextResponse.json({
      success: true,
      analytics: {
        activeJobs,
        totalApplications,
        averageMatch: Math.round(avgMatchScore),
        avgTimeToHireDays: Math.round(avgTimeToHireDays * 10) / 10,
        pipeline,
        topJobs,
      },
    });
  } catch (error) {
    console.error('Analytics error:', error);
    return NextResponse.json(
      { error: 'Failed to fetch analytics', details: String(error) },
      { status: 500 },
    );
  }
}
