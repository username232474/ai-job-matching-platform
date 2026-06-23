export const runtime = 'nodejs';

import { NextRequest, NextResponse } from 'next/server';
import { sql } from '@backend/lib/db/client';
import { cookies } from 'next/headers';
import jwt from 'jsonwebtoken';
import { createAuditLog } from '@/lib/services/auditLogService';

const SECRET = process.env.JWT_SECRET || 'secret';

async function getAdminUser() {
  const token = (await cookies()).get('auth_token')?.value;
  if (!token) return null;
  try {
    const u = jwt.verify(token, SECRET) as { id: string; role: string };
    return u.role === 'admin' ? u : null;
  } catch { return null; }
}

// GET /api/admin/jobs
export async function GET(request: NextRequest) {
  const admin = await getAdminUser();
  if (!admin) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { searchParams } = new URL(request.url);
  const page = Math.max(1, parseInt(searchParams.get('page') ?? '1', 10));
  const limit = Math.min(100, parseInt(searchParams.get('limit') ?? '20', 10));
  const offset = (page - 1) * limit;
  const isActiveParam = searchParams.get('isActive') ?? null;
  const search = searchParams.get('search') ?? '';

  try {
    // All camelCase columns: isActive, createdAt, employerId, companyName, userId
    let jobs = await sql`
      SELECT
        j.id,
        j.title,
        j.location,
        j."jobType",
        j."isActive",
        j."createdAt",
        j."updatedAt",
        j."employerId",
        ep."companyName",
        u.email AS "employerEmail",
        (SELECT COUNT(*)::int FROM applications WHERE "jobId" = j.id) AS "applicationCount"
      FROM jobs j
      LEFT JOIN employer_profiles ep ON ep."userId" = j."employerId"
      LEFT JOIN users u ON u.id = j."employerId"
      ORDER BY j."createdAt" DESC
    `;

    if (isActiveParam !== null) jobs = jobs.filter(j => j.isActive === (isActiveParam === 'true'));
    if (search) {
      const q = search.toLowerCase();
      jobs = jobs.filter(j =>
        String(j.title ?? '').toLowerCase().includes(q) ||
        String(j.companyName ?? '').toLowerCase().includes(q)
      );
    }

    const total = jobs.length;
    const paged = jobs.slice(offset, offset + limit).map(j => ({
      id: j.id,
      title: j.title,
      companyName: j.companyName ?? 'Unknown',
      location: j.location,
      jobType: j.jobType,
      isActive: j.isActive,
      createdAt: j.createdAt,
      applicationCount: j.applicationCount ?? 0,
      employerEmail: j.employerEmail ?? '',
    }));

    return NextResponse.json({ jobs: paged, total, page, limit });
  } catch (error) {
    console.error('Admin jobs GET error:', error);
    return NextResponse.json({ error: 'Failed to fetch jobs' }, { status: 500 });
  }
}

// PATCH /api/admin/jobs — activate or deactivate
export async function PATCH(request: NextRequest) {
  const admin = await getAdminUser();
  if (!admin) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { jobId, action } = await request.json();
  if (!jobId || !action) return NextResponse.json({ error: 'jobId and action are required' }, { status: 400 });

  const jobRows = await sql`SELECT id, title FROM jobs WHERE id = ${jobId}`;
  if (!jobRows.length) return NextResponse.json({ error: 'Job not found' }, { status: 404 });

  if (action === 'activate') {
    await sql`UPDATE jobs SET "isActive" = true, "updatedAt" = NOW() WHERE id = ${jobId}`;
    await createAuditLog({ userId: admin.id, action: 'ADMIN_ACTIVATE_JOB', entityType: 'job', entityId: String(jobId), newValues: { action } });
  } else if (action === 'deactivate' || action === 'remove') {
    await sql`UPDATE jobs SET "isActive" = false, "updatedAt" = NOW() WHERE id = ${jobId}`;
    await createAuditLog({ userId: admin.id, action: 'ADMIN_REMOVE_JOB', entityType: 'job', entityId: String(jobId), newValues: { action } });
  } else {
    return NextResponse.json({ error: 'Invalid action' }, { status: 400 });
  }

  return NextResponse.json({ success: true });
}

// DELETE /api/admin/jobs?jobId=xxx
export async function DELETE(request: NextRequest) {
  const admin = await getAdminUser();
  if (!admin) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const jobId = new URL(request.url).searchParams.get('jobId');
  if (!jobId) return NextResponse.json({ error: 'jobId is required' }, { status: 400 });

  const jobRows = await sql`SELECT id, title FROM jobs WHERE id = ${jobId}`;
  if (!jobRows.length) return NextResponse.json({ error: 'Job not found' }, { status: 404 });

  await createAuditLog({ userId: admin.id, action: 'ADMIN_DELETE_JOB', entityType: 'job', entityId: jobId, oldValues: { title: jobRows[0].title } });

  // Delete in correct order — camelCase FK columns
  await sql`DELETE FROM applications WHERE "jobId" = ${jobId}`.catch(() => {});
  await sql`DELETE FROM saved_jobs WHERE "jobId" = ${jobId}`.catch(() => {});
  await sql`DELETE FROM job_skills WHERE "jobId" = ${jobId}`.catch(() => {});
  await sql`DELETE FROM jobs WHERE id = ${jobId}`;

  return NextResponse.json({ success: true });
}
