export const runtime = 'nodejs';

import { neon } from '@neondatabase/serverless';
import { NextResponse } from 'next/server';
import { getCurrentUser, requireRole } from '@/lib/auth/get-user';

const sql = neon(process.env.DATABASE_URL!);

export async function GET() {
  try {
    const user = requireRole(await getCurrentUser(), ['employer', 'admin']);
    if (!user) return NextResponse.json({ error: 'Forbidden' }, { status: 403 });

    const [ep] = await sql`SELECT id, company_name FROM employer_profiles WHERE user_id = ${user.id}`;
    if (!ep) return NextResponse.json({ error: 'Employer profile not found' }, { status: 404 });

    const jobs = await sql`SELECT id FROM jobs WHERE employer_id = ${ep.id}`;
    const jobIds = jobs.map(j => j.id);

    let totalApplications = 0, shortlisted = 0, hired = 0;
    if (jobIds.length > 0) {
      const [appStats] = await sql`
        SELECT
          COUNT(*)::int as total,
          COUNT(*) FILTER (WHERE status = 'shortlisted')::int as shortlisted,
          COUNT(*) FILTER (WHERE status = 'hired')::int as hired
        FROM applications WHERE job_id = ANY(${jobIds})
      `;
      totalApplications = appStats.total;
      shortlisted = appStats.shortlisted;
      hired = appStats.hired;
    }

    const recentJobs = await sql`
      SELECT j.id, j.title, j.is_active, j.created_at,
        (SELECT COUNT(*)::int FROM applications WHERE job_id = j.id) as applicant_count
      FROM jobs j WHERE j.employer_id = ${ep.id}
      ORDER BY j.created_at DESC LIMIT 5
    `;

    return NextResponse.json({
      success: true,
      company: ep.company_name,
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
