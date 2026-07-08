/**
 * Employer Analytics API
 * DB column names (camelCase — Drizzle schema):
 *   jobs: id, title, "isActive", "employerId", "createdAt"
 *   applications: id, "jobId", "jobSeekerId", status, "appliedAt", "updatedAt"
 *   employer_profiles: id, "userId"
 */
import { sql } from '@backend/lib/db/client';
import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import jwt from 'jsonwebtoken';

const SECRET = process.env.JWT_SECRET || 'secret';

async function getUser() {
  const token = (await cookies()).get('auth_token')?.value;
  if (!token) return null;
  try { return jwt.verify(token, SECRET) as { id: string; role: string; name: string; email: string }; }
  catch { return null; }
}

const EMPTY = {
  activeJobs: 0, totalApplications: 0, averageMatch: 0,
  avgTimeToHireDays: 0,
  pipeline: { applied: 0, reviewed: 0, shortlisted: 0, hired: 0, rejected: 0 },
  topJobs: [],
};

export async function GET() {
  try {
    const user = await getUser();
    if (!user || user.role !== 'employer') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // jobs."employerId" is a FK to employer_profiles.id — not users.id
    const epRows = await sql`SELECT id FROM employer_profiles WHERE "userId" = ${user.id} LIMIT 1`;
    if (!epRows.length) {
      return NextResponse.json({ success: true, analytics: EMPTY });
    }
    const employerProfileId = String(epRows[0].id);

    const jobs = await sql`
      SELECT id, title, "isActive"
      FROM jobs
      WHERE "employerId" = ${employerProfileId}
    `;

    if (jobs.length === 0) {
      return NextResponse.json({ success: true, analytics: EMPTY });
    }

    // Applications — join on "jobId", include match_score
    const applications = await sql`
      SELECT a.id, a."jobId", a.status, a."appliedAt", a."updatedAt", a.match_score, j.title AS job_title
      FROM applications a
      JOIN jobs j ON a."jobId" = j.id
      WHERE j."employerId" = ${employerProfileId}
    `;

    const activeJobs = jobs.filter((j) => j.isActive).length;
    const totalApplications = applications.length;

    const pipeline = {
      applied:     applications.filter((a) => a.status === 'applied').length,
      reviewed:    applications.filter((a) => a.status === 'reviewed').length,
      shortlisted: applications.filter((a) => a.status === 'shortlisted').length,
      hired:       applications.filter((a) => a.status === 'hired').length,
      rejected:    applications.filter((a) => a.status === 'rejected').length,
    };

    // Time to hire (days from appliedAt to updatedAt for hired apps)
    const hiredApps = applications.filter((a) => a.status === 'hired');
    const avgTimeToHireDays =
      hiredApps.length > 0
        ? Math.round(
            hiredApps.reduce((sum, a) => {
              const days = Math.max(
                0,
                Math.ceil(
                  (new Date(String(a.updatedAt)).getTime() - new Date(String(a.appliedAt)).getTime()) /
                    86400000,
                ),
              );
              return sum + days;
            }, 0) / hiredApps.length,
          )
        : 0;

    // Average match score — use COALESCE so NULLs count as 0, then round to 2 dp
    const scoredApps = applications.filter((a) => a.match_score !== null && a.match_score !== undefined);
    const averageMatch =
      scoredApps.length > 0
        ? parseFloat(
            (scoredApps.reduce((sum, a) => sum + parseFloat(String(a.match_score)), 0) / scoredApps.length).toFixed(2),
          )
        : 0;
    // Top jobs by application count, with per-job average match score
    const topJobs = jobs
      .map((job) => {
        const jobApps = applications.filter((a) => a.jobId === job.id);
        const jobScoredApps = jobApps.filter((a) => a.match_score !== null && a.match_score !== undefined);
        const avgMatch =
          jobScoredApps.length > 0
            ? parseFloat(
                (jobScoredApps.reduce((sum, a) => sum + parseFloat(String(a.match_score)), 0) / jobScoredApps.length).toFixed(2),
              )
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
        averageMatch, // Calculated from match_score column, rounded to 2 decimal places
        avgTimeToHireDays,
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
