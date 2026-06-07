export const runtime = 'nodejs';

import { NextRequest, NextResponse } from 'next/server';
import { neon } from '@neondatabase/serverless';
import { cookies } from 'next/headers';
import jwt from 'jsonwebtoken';
import { createAuditLog } from '@/lib/services/auditLogService';

const sql = neon(process.env.DATABASE_URL!);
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
    let jobs = await sql`
      SELECT
        j.id, j.title, j.location, j.job_type, j.is_active, j.created_at, j.updated_at,
        ep.company_name, ep.user_id as employer_user_id, u.email as employer_email,
        (SELECT COUNT(*)::int FROM applications WHERE job_id = j.id) as application_count
      FROM jobs j
      LEFT JOIN employer_profiles ep ON ep.id = j.employer_id
      LEFT JOIN users u ON u.id = ep.user_id
      ORDER BY j.created_at DESC
    `;

    // Filter in JS
    if (isActiveParam !== null) jobs = jobs.filter(j => j.is_active === (isActiveParam === 'true'));
    if (search) jobs = jobs.filter(j =>
      String(j.title).toLowerCase().includes(search.toLowerCase()) ||
      String(j.company_name ?? '').toLowerCase().includes(search.toLowerCase())
    );

    const total = jobs.length;
    const paged = jobs.slice(offset, offset + limit);

    return NextResponse.json({ jobs: paged, total, page, limit });
  } catch (error) {
    console.error('Admin jobs GET error:', error);
    return NextResponse.json({ error: 'Failed to fetch jobs' }, { status: 500 });
  }
}

// PATCH /api/admin/jobs
export async function PATCH(request: NextRequest) {
  const admin = await getAdminUser();
  if (!admin) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { jobId, action } = await request.json();
  if (!jobId || !action) return NextResponse.json({ error: 'jobId and action are required' }, { status: 400 });

  const jobRows = await sql`SELECT * FROM jobs WHERE id = ${jobId}`;
  if (!jobRows.length) return NextResponse.json({ error: 'Job not found' }, { status: 404 });

  let auditAction = '';
  if (action === 'activate') {
    await sql`UPDATE jobs SET is_active = true, updated_at = NOW() WHERE id = ${jobId}`;
    auditAction = 'ADMIN_ACTIVATE_JOB';
  } else if (action === 'deactivate' || action === 'remove') {
    await sql`UPDATE jobs SET is_active = false, updated_at = NOW() WHERE id = ${jobId}`;
    auditAction = 'ADMIN_REMOVE_JOB';
  } else {
    return NextResponse.json({ error: 'Invalid action' }, { status: 400 });
  }

  await createAuditLog({ userId: admin.id, action: auditAction, entityType: 'job', entityId: String(jobId), newValues: { action } });
  return NextResponse.json({ success: true });
}

// DELETE /api/admin/jobs?jobId=xxx
export async function DELETE(request: NextRequest) {
  const admin = await getAdminUser();
  if (!admin) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const jobId = new URL(request.url).searchParams.get('jobId');
  if (!jobId) return NextResponse.json({ error: 'jobId is required' }, { status: 400 });

  const jobRows = await sql`SELECT * FROM jobs WHERE id = ${jobId}`;
  if (!jobRows.length) return NextResponse.json({ error: 'Job not found' }, { status: 404 });

  await createAuditLog({ userId: admin.id, action: 'ADMIN_DELETE_JOB', entityType: 'job', entityId: jobId, oldValues: { title: jobRows[0].title } });

  await sql`DELETE FROM applications WHERE job_id = ${jobId}`;
  await sql`DELETE FROM saved_jobs WHERE job_id = ${jobId}`;
  await sql`DELETE FROM recommendation_events WHERE job_id = ${jobId}`;
  await sql`DELETE FROM job_skills WHERE job_id = ${jobId}`;
  await sql`DELETE FROM jobs WHERE id = ${jobId}`;

  return NextResponse.json({ success: true });
}
