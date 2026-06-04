export const runtime = 'nodejs';

import { neon } from '@neondatabase/serverless';
import { NextResponse } from 'next/server';
import { getCurrentUser, requireRole } from '@backend/lib/auth/get-user';
import { mapApplicationWithJob } from '@backend/lib/applications/serialize';

const sql = neon(process.env.DATABASE_URL!);

// GET — seeker's applications + dashboard stats (parallel to api/jobs/my)
export async function GET() {
  try {
    const user = requireRole(await getCurrentUser(), ['job_seeker']);
    if (!user) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const rows = await sql`
      SELECT
        a.*,
        j.title,
        j.company_name,
        j.location,
        j.job_type,
        j.experience_level,
        j.salary_min,
        j.salary_max,
        j.is_active,
        j.application_deadline,
        j.created_at as "jobCreatedAt"
      FROM applications a
      JOIN jobs j ON j.id = a.job_id
      WHERE a.seeker_id = ${user.id}
      ORDER BY a.applied_at DESC
    `;

    const applications = rows.map((r) =>
      mapApplicationWithJob(r as Record<string, unknown>)
    );

    const pending = applications.filter(
      (a) => a.status === 'applied' || a.status === 'reviewed'
    ).length;
    const shortlisted = applications.filter(
      (a) => a.status === 'shortlisted' || a.status === 'hired'
    ).length;

    return NextResponse.json({
      applications,
      stats: {
        total: applications.length,
        pending,
        shortlisted,
        rejected: applications.filter((a) => a.status === 'rejected').length,
      },
      recent: applications.slice(0, 5),
    });
  } catch (error) {
    console.error('GET applications/my error:', error);
    return NextResponse.json({ error: 'Failed to fetch applications' }, { status: 500 });
  }
}
