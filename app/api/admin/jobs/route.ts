import { NextRequest, NextResponse } from 'next/server';
import { neon } from '@neondatabase/serverless';
import { cookies } from 'next/headers';
import jwt from 'jsonwebtoken';
import { createAuditLog } from '@/lib/services/auditLogService';

export const runtime = 'nodejs';

const sql = neon(process.env.DATABASE_URL!);
const SECRET = process.env.JWT_SECRET || 'secret';

async function getAdminUser(req: NextRequest) {
  const token = (await cookies()).get('auth_token')?.value;
  if (!token) return null;
  try {
    const user = jwt.verify(token, SECRET) as { id: string; role: string };
    if (user.role !== 'admin') return null;
    return user;
  } catch {
    return null;
  }
}

// GET /api/admin/jobs — list all jobs with employer info for moderation
export async function GET(request: NextRequest) {
  const admin = await getAdminUser(request);
  if (!admin) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { searchParams } = new URL(request.url);
  const page = Math.max(1, parseInt(searchParams.get('page') ?? '1', 10));
  const limit = Math.min(100, parseInt(searchParams.get('limit') ?? '20', 10));
  const offset = (page - 1) * limit;
  const isActive = searchParams.get('isActive');
  const search = searchParams.get('search') ?? '';

  const jobs = await sql`
    SELECT
      j.id, j.title, j.description, j.location, j."jobType", j."isActive",
      j."createdAt", j."updatedAt", j.views,
      ep."companyName", ep."userId" as "employerUserId", u.email as "employerEmail",
      (SELECT COUNT(*) FROM applications WHERE "jobId" = j.id) as "applicationCount"
    FROM jobs j
    JOIN employer_profiles ep ON ep.id = j."employerId"
    JOIN users u ON u.id = ep."userId"
    WHERE
      (${isActive ?? null} IS NULL OR j."isActive" = ${isActive === 'true'})
      AND (${search} = '' OR j.title ILIKE ${'%' + search + '%'} OR ep."companyName" ILIKE ${'%' + search + '%'})
    ORDER BY j."createdAt" DESC
    LIMIT ${limit} OFFSET ${offset}
  `;

  const [countRow] = await sql`
    SELECT COUNT(*) as count
    FROM jobs j
    JOIN employer_profiles ep ON ep.id = j."employerId"
    WHERE
      (${isActive ?? null} IS NULL OR j."isActive" = ${isActive === 'true'})
      AND (${search} = '' OR j.title ILIKE ${'%' + search + '%'} OR ep."companyName" ILIKE ${'%' + search + '%'})
  `;

  return NextResponse.json({ jobs, total: parseInt(countRow.count, 10), page, limit });
}

// PATCH /api/admin/jobs — approve, flag, or remove a job listing
export async function PATCH(request: NextRequest) {
  const admin = await getAdminUser(request);
  if (!admin) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { jobId, action } = await request.json();
  if (!jobId || !action) {
    return NextResponse.json({ error: 'jobId and action are required' }, { status: 400 });
  }

  const jobRows = await sql`SELECT * FROM jobs WHERE id = ${jobId}`;
  if (jobRows.length === 0) {
    return NextResponse.json({ error: 'Job not found' }, { status: 404 });
  }

  let auditAction: string;

  if (action === 'activate') {
    await sql`UPDATE jobs SET "isActive" = true, "updatedAt" = NOW() WHERE id = ${jobId}`;
    auditAction = 'ADMIN_ACTIVATE_JOB';
  } else if (action === 'deactivate' || action === 'remove') {
    await sql`UPDATE jobs SET "isActive" = false, "updatedAt" = NOW() WHERE id = ${jobId}`;
    auditAction = 'ADMIN_REMOVE_JOB';
  } else {
    return NextResponse.json({ error: 'Invalid action. Use activate or deactivate' }, { status: 400 });
  }

  await createAuditLog({
    userId: admin.id,
    action: auditAction,
    entityType: 'job',
    entityId: jobId,
    oldValues: { isActive: jobRows[0].isActive, title: jobRows[0].title },
    newValues: { action },
    ipAddress: request.headers.get('x-forwarded-for') ?? undefined,
    userAgent: request.headers.get('user-agent') ?? undefined,
  });

  return NextResponse.json({ success: true });
}

// DELETE /api/admin/jobs?jobId=xxx — permanently delete a job
export async function DELETE(request: NextRequest) {
  const admin = await getAdminUser(request);
  if (!admin) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { searchParams } = new URL(request.url);
  const jobId = searchParams.get('jobId');
  if (!jobId) return NextResponse.json({ error: 'jobId is required' }, { status: 400 });

  const jobRows = await sql`SELECT * FROM jobs WHERE id = ${jobId}`;
  if (jobRows.length === 0) return NextResponse.json({ error: 'Job not found' }, { status: 404 });

  await createAuditLog({
    userId: admin.id,
    action: 'ADMIN_DELETE_JOB',
    entityType: 'job',
    entityId: jobId,
    oldValues: { title: jobRows[0].title },
    ipAddress: request.headers.get('x-forwarded-for') ?? undefined,
    userAgent: request.headers.get('user-agent') ?? undefined,
  });

  await sql`DELETE FROM applications WHERE "jobId" = ${jobId}`;
  await sql`DELETE FROM saved_jobs WHERE "jobId" = ${jobId}`;
  await sql`DELETE FROM recommendation_events WHERE "jobId" = ${jobId}`;
  await sql`DELETE FROM job_skills WHERE "jobId" = ${jobId}`;
  await sql`DELETE FROM jobs WHERE id = ${jobId}`;

  return NextResponse.json({ success: true });
}
