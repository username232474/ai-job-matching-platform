export const runtime = 'nodejs';

import { sql } from '@backend/lib/db/client';
import { NextResponse } from 'next/server';
import { getCurrentUser, requireRole } from '@backend/lib/auth/get-user';


export async function GET() {
  try {
    const user = requireRole(await getCurrentUser(), ['job_seeker']);
    if (!user) return NextResponse.json({ error: 'Forbidden' }, { status: 403 });

    const rows = await sql`
      SELECT
        a.id, a.jobId, a.jobSeekerId, a.status, a.match_score,
        a.coverLetter, a.appliedAt, a."updatedAt",
        j.title, j.location, j.jobType, j.experienceLevel,
        j.salaryMin, j.salaryMax, j.isActive, j.applicationDeadline,
        j.createdAt as job_created_at,
        COALESCE(ep."companyName", 'Unknown Company') as "companyName"
      FROM applications a
      JOIN jobs j ON j.id = a.jobId
      LEFT JOIN employer_profiles ep ON ep.id = j.employerId
      WHERE a.jobSeekerId = ${user.id}
      ORDER BY a.appliedAt DESC
    `;

    const applications = rows.map(r => ({
      id: String(r.id),
      jobId: String(r.jobId),
      seekerId: String(r.jobSeekerId),
      status: r.status,
      matchScore: r.match_score ? Number(r.match_score) : null,
      coverLetter: r.coverLetter ?? null,
      appliedAt: String(r.appliedAt),
      updatedAt: String(r."updatedAt"),
      job: {
        id: String(r.jobId),
        title: String(r.title),
        companyName: String(r."companyName"),
        location: String(r.location ?? ''),
        jobType: r."jobType",
        experienceLevel: r."experienceLevel",
        salaryMin: r."salaryMin" ? Number(r."salaryMin") : null,
        salaryMax: r."salaryMax" ? Number(r."salaryMax") : null,
        isActive: Boolean(r."isActive"),
        applicationDeadline: r."applicationDeadline" ?? null,
        createdAt: String(r.job_created_at),
      },
    }));

    return NextResponse.json({
      applications,
      stats: {
        total: applications.length,
        pending: applications.filter(a => a.status === 'applied' || a.status === 'reviewed').length,
        shortlisted: applications.filter(a => a.status === 'shortlisted' || a.status === 'hired').length,
        rejected: applications.filter(a => a.status === 'rejected').length,
      },
      recent: applications.slice(0, 5),
    });
  } catch (error) {
    console.error('GET applications/my error:', error);
    return NextResponse.json({ error: 'Failed to fetch applications' }, { status: 500 });
  }
}
