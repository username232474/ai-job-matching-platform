export const runtime = 'nodejs';

import { neon } from '@neondatabase/serverless';
import { NextResponse } from 'next/server';
import { getCurrentUser, requireRole } from '@backend/lib/auth/get-user';
import { mapApplicationRow } from '@backend/lib/applications/serialize';
import { newId } from '@backend/lib/db/ids';
import type { ApplicationStatus } from '@shared/types/jobs';

const sql = neon(process.env.DATABASE_URL!);

type RouteParams = { params: Promise<{ id: string }> };

const VALID_STATUSES: ApplicationStatus[] = [
  'applied',
  'reviewed',
  'shortlisted',
  'rejected',
  'hired',
];

async function getApplicationById(id: string) {
  const rows = await sql`SELECT * FROM applications WHERE id = ${id}`;
  return rows.length > 0 ? (rows[0] as Record<string, unknown>) : null;
}

// GET — application details
export async function GET(_request: Request, { params }: RouteParams) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { id } = await params;
    const row = await getApplicationById(id);
    if (!row) {
      return NextResponse.json({ error: 'Application not found' }, { status: 404 });
    }

    const app = mapApplicationRow(row);
    const isSeeker = user.role.toUpperCase().includes('SEEKER');
    const isAdmin = user.role.toUpperCase().includes('ADMIN');

    if (isSeeker && app.seekerId !== user.id) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    if (!isSeeker && !isAdmin) {
      const jobRows = await sql`
        SELECT j."employerId" FROM jobs j WHERE j.id = ${app.jobId}
      `;
      const empRows = await sql`
        SELECT id FROM employer_profiles WHERE "userId" = ${user.id}
      `;
      if (
        empRows.length === 0 ||
        String(empRows[0].id) !== String(jobRows[0]?.employerId)
      ) {
        return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
      }
    }

    return NextResponse.json({ application: app });
  } catch (error) {
    console.error('GET application error:', error);
    return NextResponse.json({ error: 'Failed to fetch application' }, { status: 500 });
  }
}

async function updateStatus(request: Request, { params }: RouteParams) {
  const user = requireRole(await getCurrentUser(), ['employer', 'admin']);
  if (!user) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  const { id } = await params;
  const { status } = await request.json();

  if (!VALID_STATUSES.includes(status)) {
    return NextResponse.json({ error: 'Invalid status' }, { status: 400 });
  }

  const row = await getApplicationById(id);
  if (!row) {
    return NextResponse.json({ error: 'Application not found' }, { status: 404 });
  }

  const app = mapApplicationRow(row);

  if (!user.role.toUpperCase().includes('ADMIN')) {
    const jobRows = await sql`
      SELECT j."employerId", j.title FROM jobs j WHERE j.id = ${app.jobId}
    `;
    const empRows = await sql`
      SELECT id FROM employer_profiles WHERE "userId" = ${user.id}
    `;
    if (
      empRows.length === 0 ||
      String(empRows[0].id) !== String(jobRows[0]?.employerId)
    ) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    await sql`
      UPDATE applications SET status = ${status}, "updatedAt" = NOW() WHERE id = ${id}
    `;

    try {
      const notifId = newId('notif');
      await sql`
        INSERT INTO notifications (id, "userId", type, title, message, "isRead", "createdAt")
        VALUES (
          ${notifId},
          ${app.seekerId},
          'application_status',
          'Application Status Updated',
          ${`Your application for "${jobRows[0].title}" is now: ${status}.`},
          false,
          NOW()
        )
      `;
    } catch (notifErr) {
      console.warn('Status notification failed:', notifErr);
    }
  } else {
    await sql`
      UPDATE applications SET status = ${status}, "updatedAt" = NOW() WHERE id = ${id}
    `;
  }

  const updated = await getApplicationById(id);
  return NextResponse.json({
    application: mapApplicationRow(updated as Record<string, unknown>),
  });
}

// PUT — employer updates application status
export async function PUT(request: Request, ctx: RouteParams) {
  try {
    return await updateStatus(request, ctx);
  } catch (error) {
    console.error('PUT application error:', error);
    return NextResponse.json({ error: 'Failed to update application' }, { status: 500 });
  }
}

// PATCH — alias for PUT
export async function PATCH(request: Request, ctx: RouteParams) {
  return PUT(request, ctx);
}

// DELETE — seeker withdraws application
export async function DELETE(_request: Request, { params }: RouteParams) {
  try {
    const user = requireRole(await getCurrentUser(), ['job_seeker']);
    if (!user) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const { id } = await params;
    const row = await getApplicationById(id);
    if (!row) {
      return NextResponse.json({ error: 'Application not found' }, { status: 404 });
    }

    const app = mapApplicationRow(row);
    if (app.seekerId !== user.id) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    if (app.status !== 'applied' && app.status !== 'reviewed') {
      return NextResponse.json(
        { error: 'Cannot withdraw application in current status' },
        { status: 400 }
      );
    }

    await sql`DELETE FROM applications WHERE id = ${id}`;
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('DELETE application error:', error);
    return NextResponse.json({ error: 'Failed to withdraw application' }, { status: 500 });
  }
}
