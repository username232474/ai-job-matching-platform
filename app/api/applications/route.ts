export const runtime = 'nodejs';

import { sql } from '@backend/lib/db/client';
import { NextResponse } from 'next/server';
import { getCurrentUser, requireRole } from '@backend/lib/auth/get-user';
import { newId } from '@backend/lib/db/ids';
import { mapApplicationRow, mapApplicationWithJob } from '@backend/lib/applications/serialize';

// GET — seeker: list own applications or check ?jobId= ; employer: list applications
export async function GET(request: Request) {
  try {
    const user = await getCurrentUser();
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const { searchParams } = new URL(request.url);
    const jobId = searchParams.get('jobId');
    const isSeeker = user.role === 'job_seeker' || user.role === 'candidate';

    if (isSeeker && jobId) {
      // Check if already applied
      const rows = await sql`
        SELECT id FROM applications WHERE job_id = ${jobId} AND seeker_id = ${user.id} LIMIT 1
      `;
      return NextResponse.json({
        applied: rows.length > 0,
        applicationId: rows.length > 0 ? String(rows[0].id) : null,
      });
    }

    if (isSeeker) {
      const rows = await sql`
        SELECT
          a.*,
          j.title, j.location, j.job_type, j.experience_level,
          j.salary_min, j.salary_max, j.is_active, j.application_deadline,
          j.created_at AS job_created_at,
          COALESCE(ep.company_name, 'Unknown Company') AS company_name
        FROM applications a
        JOIN jobs j ON j.id = a.job_id
        LEFT JOIN employer_profiles ep ON ep.id = j.employer_id
        WHERE a.seeker_id = ${user.id}
        ORDER BY a.applied_at DESC
      `;
      return NextResponse.json({ applications: rows.map(mapApplicationWithJob) });
    }

    // Employer / admin
    const employer = requireRole(user, ['employer', 'admin']);
    if (!employer) return NextResponse.json({ error: 'Forbidden' }, { status: 403 });

    let employerProfileId: number | null = null;
    if (employer.role !== 'admin') {
      const empProfile = await sql`SELECT id FROM employer_profiles WHERE user_id = ${employer.id}`;
      if (empProfile.length === 0) return NextResponse.json({ applications: [] });
      employerProfileId = empProfile[0].id;
    }

    if (jobId) {
      const rows = await sql`
        SELECT a.*, u.name AS candidate_name, u.email AS candidate_email
        FROM applications a
        JOIN jobs j ON j.id = a.job_id
        JOIN users u ON u.id = a.seeker_id
        WHERE a.job_id = ${jobId}
        ${employerProfileId != null ? sql`AND j.employer_id = ${employerProfileId}` : sql``}
        ORDER BY a.applied_at DESC
      `;
      return NextResponse.json({ applications: rows.map(mapApplicationRow) });
    }

    const rows = await sql`
      SELECT a.*, j.title AS job_title
      FROM applications a
      JOIN jobs j ON j.id = a.job_id
      ${employerProfileId != null ? sql`WHERE j.employer_id = ${employerProfileId}` : sql``}
      ORDER BY a.applied_at DESC
    `;
    return NextResponse.json({ applications: rows.map(mapApplicationRow) });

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

    // Check job exists and is active
    const jobRows = await sql`
      SELECT id, title, employer_id FROM jobs WHERE id = ${jobId} AND is_active = true
    `;
    if (jobRows.length === 0) return NextResponse.json({ error: 'Job not found or inactive' }, { status: 404 });

    // Check for duplicate
    const existing = await sql`
      SELECT id FROM applications WHERE job_id = ${jobId} AND seeker_id = ${user.id}
    `;
    if (existing.length > 0) return NextResponse.json({ error: 'You have already applied to this job' }, { status: 400 });

    // Create application (id is serial)
    const inserted = await sql`
      INSERT INTO applications (job_id, seeker_id, status, cover_letter, applied_at, updated_at)
      VALUES (${jobId}, ${user.id}, 'applied', ${coverLetter || null}, NOW(), NOW())
      RETURNING *
    `;

    // Notify employer (non-fatal)
    try {
      const empUser = await sql`
        SELECT user_id FROM employer_profiles WHERE id = ${jobRows[0].employer_id}
      `;
      if (empUser[0]?.user_id) {
        await sql`
          INSERT INTO notifications (user_id, type, title, message, is_read, created_at)
          VALUES (
            ${empUser[0].user_id}, 'new_candidate',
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
      application: mapApplicationRow(inserted[0] as Record<string, unknown>),
    }, { status: 201 });

  } catch (error) {
    console.error('POST application error:', error);
    return NextResponse.json({ error: 'Failed to submit application' }, { status: 500 });
  }
}
