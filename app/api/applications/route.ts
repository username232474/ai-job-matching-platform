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
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const { searchParams } = new URL(request.url);
    const jobId = searchParams.get('jobId');
    const isSeeker = user.role === 'candidate' || user.role === 'job_seeker' || user.role?.toUpperCase().includes('SEEKER');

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
          j.title, j.location, j."jobType", j."experienceLevel",
          j."salaryMin", j."salaryMax", j."isActive", j."applicationDeadline",
          j."createdAt" as "jobCreatedAt",
          ep."companyName"
        FROM applications a
        JOIN jobs j ON j.id = a."jobId"
        LEFT JOIN employer_profiles ep ON ep.id = j."employerId"
        WHERE a."jobSeekerId" = ${user.id}
        ORDER BY a."appliedAt" DESC
      `;
      return NextResponse.json({ applications: rows.map(mapApplicationWithJob) });
    }

    const employer = requireRole(user, ['employer', 'admin']);
    if (!employer) return NextResponse.json({ error: 'Forbidden' }, { status: 403 });

    let employerProfileId = '';
    if (employer.role !== 'admin') {
      const empProfile = await sql`SELECT id FROM employer_profiles WHERE "userId" = ${employer.id}`;
      if (empProfile.length === 0) return NextResponse.json({ applications: [] });
      employerProfileId = String(empProfile[0].id);
    }

    if (jobId) {
      const rows = await sql`
        SELECT a.*, u.name as "candidateName", u.email as "candidateEmail"
        FROM applications a
        JOIN jobs j ON j.id = a."jobId"
        JOIN users u ON u.id = a."jobSeekerId"
        WHERE a."jobId" = ${jobId}
        ${employer.role !== 'admin' ? sql`AND j."employerId" = ${employerProfileId}` : sql``}
        ORDER BY a."appliedAt" DESC
      `;
      return NextResponse.json({ applications: rows.map(mapApplicationRow) });
    }

    const rows = await sql`
      SELECT a.*, j.title as "jobTitle"
      FROM applications a
      JOIN jobs j ON j.id = a."jobId"
      ${employer.role !== 'admin' ? sql`WHERE j."employerId" = ${employerProfileId}` : sql``}
      ORDER BY a."appliedAt" DESC
    `;
    return NextResponse.json({ applications: rows.map(mapApplicationRow) });
  } catch (error) {
    console.error('GET applications error:', error);
    return NextResponse.json({ error: 'Failed to fetch applications' }, { status: 500 });
  }
}

// POST — job seeker applies to a job (FIXED)
export async function POST(request: Request) {
  try {
    const currentUser = await getCurrentUser();
    if (!currentUser) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    
    // Check if user is a candidate (job seeker) - FIXED ROLE CHECK
    const isCandidate = currentUser.role === 'candidate' || 
                        currentUser.role === 'job_seeker' ||
                        currentUser.role?.toUpperCase().includes('SEEKER') ||
                        currentUser.role?.toUpperCase().includes('CANDIDATE');
    
    if (!isCandidate) {
      return NextResponse.json({ error: 'Only job seekers can apply' }, { status: 403 });
    }

    const { jobId, coverLetter } = await request.json();
    if (!jobId) {
      return NextResponse.json({ error: 'Job ID is required' }, { status: 400 });
    }

    // Check if job exists and is active
    const jobRows = await sql`
      SELECT id, title, "employerId" FROM jobs WHERE id = ${jobId} AND "isActive" = true
    `;
    if (jobRows.length === 0) {
      return NextResponse.json({ error: 'Job not found or inactive' }, { status: 404 });
    }

    // Check if already applied
    const existing = await sql`
      SELECT id FROM applications WHERE "jobId" = ${jobId} AND "jobSeekerId" = ${currentUser.id}
    `;
    if (existing.length > 0) {
      return NextResponse.json({ error: 'You have already applied to this job' }, { status: 400 });
    }

    // Create application
    const appId = newId('app');
    await sql`
      INSERT INTO applications (id, "jobId", "jobSeekerId", status, "coverLetter", "appliedAt", "updatedAt")
      VALUES (${appId}, ${jobId}, ${currentUser.id}, 'applied', ${coverLetter || null}, NOW(), NOW())
    `;

    // Notify employer
    try {
      const empUser = await sql`
        SELECT user_id FROM employer_profiles WHERE id = ${jobRows[0].employer_id}
      `;
      if (empUser[0]?.user_id) {
        const notifId = newId('notif');
        await sql`
          INSERT INTO notifications (id, user_id, type, title, message, is_read, created_at)
          VALUES (${notifId}, ${empUser[0].user_id}, 'new_candidate',
            'New Candidate Application',
            ${`${currentUser.name} applied for "${jobRows[0].title}".`},
            false, NOW())
        `;
      }
    } catch (notifErr) {
      console.warn('Notification insert failed:', notifErr);
    }

    const inserted = await sql`SELECT * FROM applications WHERE id = ${appId}`;
    return NextResponse.json({ 
      success: true,
      message: 'Application submitted successfully',
      application: inserted.length > 0 ? mapApplicationRow(inserted[0] as Record<string, unknown>) : { id: appId }
    }, { status: 201 });
    
  } catch (error) {
    console.error('POST application error:', error);
    return NextResponse.json({ error: 'Failed to submit application' }, { status: 500 });
  }
}