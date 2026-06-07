export const runtime = 'nodejs';

import { neon } from '@neondatabase/serverless';
import { NextResponse } from 'next/server';
import { getCurrentUser, requireRole } from '@backend/lib/auth/get-user';

const sql = neon(process.env.DATABASE_URL!);

export async function GET() {
  try {
    const user = requireRole(await getCurrentUser(), ['job_seeker']);
    if (!user) return NextResponse.json({ error: 'Forbidden' }, { status: 403 });

    const rows = await sql`
      SELECT
        a.id, a.job_id, a.seeker_id, a.status, a.match_score,
        a.cover_letter, a.applied_at, a.updated_at,
        j.title, j.location, j.job_type, j.experience_level,
        j.salary_min, j.salary_max, j.is_active, j.application_deadline,
        j.created_at as job_created_at,
        COALESCE(ep.company_name, 'Unknown Company') as company_name
      FROM applications a
      JOIN jobs j ON j.id = a.job_id
      LEFT JOIN employer_profiles ep ON ep.id = j.employer_id
      WHERE a.seeker_id = ${user.id}
      ORDER BY a.applied_at DESC
    `;

    const applications = rows.map(r => ({
      id: String(r.id),
      jobId: String(r.job_id),
      seekerId: String(r.seeker_id),
      status: r.status,
      matchScore: r.match_score ? Number(r.match_score) : null,
      coverLetter: r.cover_letter ?? null,
      appliedAt: String(r.applied_at),
      updatedAt: String(r.updated_at),
      job: {
        id: String(r.job_id),
        title: String(r.title),
        companyName: String(r.company_name),
        location: String(r.location ?? ''),
        jobType: r.job_type,
        experienceLevel: r.experience_level,
        salaryMin: r.salary_min ? Number(r.salary_min) : null,
        salaryMax: r.salary_max ? Number(r.salary_max) : null,
        isActive: Boolean(r.is_active),
        applicationDeadline: r.application_deadline ?? null,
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
