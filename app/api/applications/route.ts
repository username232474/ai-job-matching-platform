export const runtime = 'nodejs';

import { sql } from '@backend/lib/db/client';
import { NextResponse } from 'next/server';
import { getCurrentUser, requireRole } from '@backend/lib/auth/get-user';
import { newId } from '@backend/lib/db/ids';
import { computeMatchScore } from '@backend/lib/jobs/service';

// GET — seeker: list own applications; employer: list applications for their jobs
export async function GET(request: Request) {
  try {
    const user = await getCurrentUser();
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const { searchParams } = new URL(request.url);
    const jobId = searchParams.get('jobId');
    const isSeeker = user.role === 'job_seeker' || user.role === 'candidate';

    if (isSeeker && jobId) {
      const rows = await sql`
        SELECT id FROM applications WHERE "jobId" = ${jobId} AND "jobSeekerId" = ${user.id} LIMIT 1
      `;
      return NextResponse.json({
        applied: rows.length > 0,
        applicationId: rows.length > 0 ? String(rows[0].id) : null,
      });
    }

    if (isSeeker) {
      const rows = await sql`
        SELECT
          a.id,
          a."jobId",
          a."jobSeekerId",
          a.status,
          a."coverLetter",
          a."appliedAt",
          a."updatedAt",
          j.title          AS job_title,
          j.location       AS job_location,
          j."jobType"      AS job_type,
          j."experienceLevel" AS job_experience_level,
          j."salaryMin"    AS job_salary_min,
          j."salaryMax"    AS job_salary_max,
          j."isActive"     AS job_is_active,
          j."applicationDeadline" AS job_deadline,
          COALESCE(ep."companyName", 'Unknown Company') AS company_name
        FROM applications a
        JOIN jobs j ON j.id = a."jobId"
        LEFT JOIN employer_profiles ep ON ep.id = j."employerId"
        WHERE a."jobSeekerId" = ${user.id}
        ORDER BY a."appliedAt" DESC
      `;

      const applications = rows.map(r => ({
        id: String(r.id),
        jobId: String(r['jobId']),
        status: r.status,
        coverLetter: r['coverLetter'] ?? null,
        appliedAt: String(r['appliedAt']),
        updatedAt: String(r['updatedAt']),
        job: {
          id: String(r['jobId']),
          title: String(r.job_title ?? ''),
          company: String(r.company_name ?? ''),
          companyName: String(r.company_name ?? ''),
          location: String(r.job_location ?? ''),
          jobType: r.job_type ?? null,
          experienceLevel: r.job_experience_level ?? null,
          salaryMin: r.job_salary_min != null ? Number(r.job_salary_min) : null,
          salaryMax: r.job_salary_max != null ? Number(r.job_salary_max) : null,
          isActive: Boolean(r.job_is_active ?? true),
          applicationDeadline: r.job_deadline ?? null,
        },
      }));

      return NextResponse.json({ applications });
    }

    // Employer / admin
    const employer = requireRole(user, ['employer', 'admin']);
    if (!employer) return NextResponse.json({ error: 'Forbidden' }, { status: 403 });

    let employerProfileId: string | null = null;
    if (employer.role !== 'admin') {
      const empProfile = await sql`SELECT id FROM employer_profiles WHERE "userId" = ${employer.id}`;
      if (empProfile.length === 0) return NextResponse.json({ applications: [] });
      employerProfileId = String(empProfile[0].id);
    }

    if (jobId) {
      const rows = await sql`
        SELECT a.*, u.name AS candidate_name, u.email AS candidate_email
        FROM applications a
        JOIN jobs j ON j.id = a."jobId"
        JOIN users u ON u.id = a.jobSeekerId
        WHERE a."jobId" = ${jobId}
        ${employerProfileId != null ? sql`AND j."employerId" = ${employerProfileId}` : sql``}
        ORDER BY a.appliedAt DESC
      `;
      return NextResponse.json({ applications: rows });
    }

    const rows = await sql`
      SELECT a.*, j.title AS job_title
      FROM applications a
      JOIN jobs j ON j.id = a."jobId"
      ${employerProfileId != null ? sql`WHERE j."employerId" = ${employerProfileId}` : sql``}
      ORDER BY a.appliedAt DESC
    `;
    return NextResponse.json({ applications: rows });

  } catch (error) {
    console.error('GET applications error:', error);
    return NextResponse.json({ error: 'Failed to fetch applications' }, { status: 500 });
  }
}

// POST — job seeker applies to a job
export async function POST(request: Request) {
  try {
    const user = await getCurrentUser();
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const isSeeker = user.role === 'job_seeker' || user.role === 'candidate';
    if (!isSeeker) return NextResponse.json({ error: 'Only job seekers can apply' }, { status: 403 });

    const { jobId, coverLetter } = await request.json();
    if (!jobId) return NextResponse.json({ error: 'Job ID is required' }, { status: 400 });

    const jobRows = await sql`
      SELECT id, title, "employerId" FROM jobs WHERE id = ${jobId} AND "isActive" = true
    `;
    if (jobRows.length === 0) return NextResponse.json({ error: 'Job not found or inactive' }, { status: 404 });

    const existing = await sql`
      SELECT id FROM applications WHERE "jobId" = ${jobId} AND "jobSeekerId" = ${user.id}
    `;
    if (existing.length > 0) return NextResponse.json({ error: 'You have already applied to this job' }, { status: 400 });

    // Compute match score before inserting (non-fatal — defaults to null)
    let matchScore: number | null = null;
    try {
      matchScore = await computeMatchScore(user.id, jobId);
    } catch (err) {
      console.warn('Failed to compute match score for application, storing null:', err);
    }

    const appId = newId('app');
    const inserted = await sql`
      INSERT INTO applications (id, "jobId", "jobSeekerId", status, "coverLetter", match_score, "appliedAt", "updatedAt")
      VALUES (${appId}, ${jobId}, ${user.id}, 'applied', ${coverLetter || null}, ${matchScore}, NOW(), NOW())
      RETURNING *
    `;

    // Notify employer (non-fatal)
    try {
      const empUser = await sql`
        SELECT "userId" FROM employer_profiles WHERE id = ${jobRows[0].employerId}
      `;
      if (empUser[0]?.userId) {
        const notifId = newId('notif');
        await sql`
          INSERT INTO notifications (id, "userId", type, title, message, "isRead", "createdAt")
          VALUES (
            ${notifId}, ${empUser[0].userId}, 'new_candidate',
            'New Candidate Application',
            ${`${user.name} applied for "${jobRows[0].title}".`},
            false, NOW()
          )
        `;
      }
    } catch { /* non-fatal */ }

    return NextResponse.json({
      success: true,
      message: 'Application submitted successfully',
      application: inserted[0],
    }, { status: 201 });

  } catch (error) {
    console.error('POST application error:', error);
    return NextResponse.json({ error: 'Failed to submit application' }, { status: 500 });
  }
}
