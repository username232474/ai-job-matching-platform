export const runtime = 'nodejs';

import { neon } from '@neondatabase/serverless';
import { NextResponse } from 'next/server';
import { getCurrentUser, requireRole } from '@backend/lib/auth/get-user';
import { mapApplicantView } from '@backend/lib/applications/serialize';

const sql = neon(process.env.DATABASE_URL!);

type RouteParams = { params: Promise<{ jobId: string }> };

// GET — applicants for a job (employer / admin)
export async function GET(_request: Request, { params }: RouteParams) {
  try {
    const user = requireRole(await getCurrentUser(), ['employer', 'admin']);
    if (!user) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const { jobId } = await params;

    const jobRows = await sql`SELECT id, "employerId", title FROM jobs WHERE id = ${jobId}`;
    if (jobRows.length === 0) {
      return NextResponse.json({ error: 'Job not found' }, { status: 404 });
    }

    if (!user.role.toUpperCase().includes('ADMIN')) {
      const empRows = await sql`
        SELECT id FROM employer_profiles WHERE "userId" = ${user.id}
      `;
      if (empRows.length === 0 || String(empRows[0].id) !== String(jobRows[0].employerId)) {
        return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
      }
    }

    const rows = await sql`
      SELECT
        a.id AS "applicationId",
        a."jobSeekerId" AS "seekerId",
        u.name AS "seekerName",
        u.email AS "seekerEmail",
        a.status,
        a."matchScore",
        a."coverLetter",
        a."appliedAt"
      FROM applications a
      JOIN users u ON u.id = a."jobSeekerId"
      WHERE a."jobId" = ${jobId}
      ORDER BY a."appliedAt" DESC
    `;

    const applicants = rows.map((row) => mapApplicantView(row as Record<string, unknown>));

    return NextResponse.json({
      applicants,
      total: applicants.length,
      jobTitle: jobRows[0].title,
    });
  } catch (error) {
    console.error('GET job applicants error:', error);
    return NextResponse.json({ error: 'Failed to fetch applicants' }, { status: 500 });
  }
}
