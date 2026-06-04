export const runtime = 'nodejs';

import { neon } from '@neondatabase/serverless';
import { NextResponse } from 'next/server';
import { getCurrentUser, requireRole } from '@backend/lib/auth/get-user';
import { newId } from '@backend/lib/db/ids';
import { mapApplicationRow, mapApplicationWithJob } from '@backend/lib/applications/serialize';

const sql = neon(process.env.DATABASE_URL!);

// GET — seeker: list applications or check ?jobId= ; employer: list for a job via ?jobId=
export async function GET(request: Request) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const jobId = searchParams.get('jobId');
    const isSeeker = user.role.toUpperCase().includes('SEEKER');

    if (isSeeker && jobId) {
      const rows = await sql`
        SELECT id FROM applications
        WHERE "jobId" = ${jobId} AND "jobSeekerId" = ${user.id}
        LIMIT 1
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
          j.title,
          j.company_name,
          j.location,
          j."jobType",
          j."experienceLevel",
          j."salaryMin",
          j."salaryMax",
          j."isActive",
          j."applicationDeadline",
          j."createdAt" as "jobCreatedAt"
        FROM applications a
        JOIN jobs j ON j.id = a."jobId"
        WHERE a."jobSeekerId" = ${user.id}
        ORDER BY a."appliedAt" DESC
      `;
      const applications = rows.map((row) =>
        mapApplicationWithJob({ ...row, jobId: row.jobId })
      );
      return NextResponse.json({ applications });
    }

    const employer = requireRole(user, ['employer', 'admin']);
    if (!employer) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    let employerProfileId = '';
    if (!employer.role.toUpperCase().includes('ADMIN')) {
      const empProfile = await sql`
        SELECT id FROM employer_profiles WHERE "userId" = ${employer.id}
      `;
      if (empProfile.length === 0) {
        return NextResponse.json({ applications: [] });
      }
      employerProfileId = String(empProfile[0].id);
    }

    if (jobId) {
      const rows = await sql`
        SELECT a.*, u.name as "candidateName", u.email as "candidateEmail"
        FROM applications a
        JOIN jobs j ON j.id = a."jobId"
        JOIN users u ON u.id = a."jobSeekerId"
        WHERE a."jobId" = ${jobId}
        ${employer.role.toUpperCase().includes('ADMIN') ? sql`` : sql`AND j."employerId" = ${employerProfileId}`}
        ORDER BY a."appliedAt" DESC
      `;
      return NextResponse.json({ applications: rows.map(mapApplicationRow) });
    }

    const rows = await sql`
      SELECT a.*, j.title as "jobTitle"
      FROM applications a
      JOIN jobs j ON j.id = a."jobId"
      ${employer.role.toUpperCase().includes('ADMIN') ? sql`` : sql`WHERE j."employerId" = ${employerProfileId}`}
      ORDER BY a."appliedAt" DESC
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
    const user = requireRole(await getCurrentUser(), ['job_seeker']);
    if (!user) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const { jobId, coverLetter } = await request.json();
    if (!jobId) {
      return NextResponse.json({ error: 'Job ID is required' }, { status: 400 });
    }

    const jobRows = await sql`
      SELECT id, title, "employerId" FROM jobs WHERE id = ${jobId} AND "isActive" = true
    `;
    if (jobRows.length === 0) {
      return NextResponse.json({ error: 'Job not found or inactive' }, { status: 404 });
    }
    const job = jobRows[0];

    const existing = await sql`
      SELECT id FROM applications WHERE "jobId" = ${jobId} AND "jobSeekerId" = ${user.id}
    `;
    if (existing.length > 0) {
      return NextResponse.json({ error: 'Already applied to this job' }, { status: 400 });
    }

    const appId = newId('app');
    await sql`
      INSERT INTO applications (id, "jobId", "jobSeekerId", status, "coverLetter", "appliedAt", "updatedAt")
      VALUES (${appId}, ${jobId}, ${user.id}, 'applied', ${coverLetter || null}, NOW(), NOW())
    `;

    try {
      const employerProfile = await sql`
        SELECT "userId" FROM employer_profiles WHERE id = ${job.employerId}
      `;
      const employerUserId = employerProfile[0]?.userId;
      if (employerUserId) {
        const notifId = newId('notif');
        await sql`
          INSERT INTO notifications (id, "userId", type, title, message, "isRead", "createdAt")
          VALUES (
            ${notifId},
            ${employerUserId},
            'new_candidate',
            'New Candidate Application',
            ${`A candidate (${user.name}) applied for "${job.title}".`},
            false,
            NOW()
          )
        `;
      }
    } catch (notifErr) {
      console.warn('Notification insert failed:', notifErr);
    }

    const inserted = await sql`SELECT * FROM applications WHERE id = ${appId}`;
    return NextResponse.json(
      { application: mapApplicationRow(inserted[0] as Record<string, unknown>) },
      { status: 201 }
    );
  } catch (error) {
    console.error('POST application error:', error);
    return NextResponse.json({ error: 'Failed to submit application' }, { status: 500 });
  }
}
