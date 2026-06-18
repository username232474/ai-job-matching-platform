export const runtime = 'nodejs';

import { neon } from '@neondatabase/serverless';
import { NextResponse } from 'next/server';
import { getCurrentUser, requireRole } from '@/lib/auth/get-user';

const sql = neon(process.env.DATABASE_URL!);

export async function GET() {
  try {
    const user = requireRole(await getCurrentUser(), ['employer', 'admin']);
    if (!user) return NextResponse.json({ error: 'Forbidden' }, { status: 403 });

    const [ep] = await sql`SELECT id, "companyName" FROM employer_profiles WHERE "userId" = ${user.id}`;
    if (!ep) return NextResponse.json({ error: 'Employer profile not found' }, { status: 404 });

    const jobs = await sql`SELECT id FROM jobs WHERE "employerId" = ${ep.id}`;
    const jobIds = jobs.map(j => j.id);

    let totalApplications = 0, shortlisted = 0, hired = 0;
    if (jobIds.length > 0) {
      const [appStats] = await sql`
        SELECT
          COUNT(*)::int as total,
          COUNT(*) FILTER (WHERE status = 'shortlisted')::int as shortlisted,
          COUNT(*) FILTER (WHERE status = 'hired')::int as hired
        FROM applications WHERE "jobId" = ANY(${jobIds})
      `;
      totalApplications = appStats.total;
      shortlisted = appStats.shortlisted;
      hired = appStats.hired;
    }

    const recentJobs = await sql`
      SELECT j.id, j.title, j."isActive", j."createdAt",
        (SELECT COUNT(*)::int FROM applications WHERE "jobId" = j.id) as applicant_count
      FROM jobs j WHERE j."employerId" = ${ep.id}
      ORDER BY j."createdAt" DESC LIMIT 5
    `;

    return NextResponse.json({
      success: true,
      company: ep.companyName,
      stats: {
        totalJobs: jobs.length,
        activeJobs: jobs.length,
        totalApplications,
        shortlisted,
        hired,
      },
      recentJobs,
    });
  } catch (error) {
    console.error('Employer dashboard error:', error);
    return NextResponse.json({ error: 'Failed to fetch dashboard' }, { status: 500 });
  }
}
