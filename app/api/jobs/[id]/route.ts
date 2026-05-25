import { neon } from '@neondatabase/serverless';
import { NextResponse } from 'next/server';
import { getCurrentUser, requireRole } from '@/lib/auth/get-user';
import {
  getJobById,
  refreshJobEmbedding,
  upsertSkillByName,
} from '@/lib/jobs/service';
import { employerCanManageJob } from '@/lib/jobs/employer-access';

const sql = neon(process.env.DATABASE_URL!);

type RouteParams = { params: Promise<{ id: string }> };

export async function GET(_request: Request, { params }: RouteParams) {
  try {
    const { id } = await params;
    const jobId = id;

    const job = await getJobById(jobId);
    if (!job) {
      return NextResponse.json({ error: 'Job not found' }, { status: 404 });
    }

    return NextResponse.json({ job });
  } catch (error) {
    console.error('GET job error:', error);
    return NextResponse.json({ error: 'Failed to fetch job' }, { status: 500 });
  }
}

export async function PUT(request: Request, { params }: RouteParams) {
  try {
    const user = requireRole(await getCurrentUser(), ['employer', 'admin']);
    if (!user) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const { id } = await params;
    const jobId = id;
    const existing = await getJobById(jobId);
    if (!existing) {
      return NextResponse.json({ error: 'Job not found' }, { status: 404 });
    }

    if (!(await employerCanManageJob(user, jobId))) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const body = await request.json();
    const {
      title,
      description,
      companyName,
      location,
      salaryMin,
      salaryMax,
      jobType,
      experienceLevel,
      applicationDeadline,
      isActive,
      skills,
    } = body;

    await sql`
      UPDATE jobs SET
        title = COALESCE(${title ?? null}, title),
        company_name = COALESCE(${companyName ?? null}, company_name),
        description = COALESCE(${description ?? null}, description),
        location = COALESCE(${location ?? null}, location),
        "salaryMin" = COALESCE(${salaryMin ?? null}, "salaryMin"),
        "salaryMax" = COALESCE(${salaryMax ?? null}, "salaryMax"),
        "jobType" = COALESCE(${jobType ?? null}, "jobType"),
        "experienceLevel" = COALESCE(${experienceLevel ?? null}, "experienceLevel"),
        "applicationDeadline" = COALESCE(${applicationDeadline ?? null}, "applicationDeadline"),
        "isActive" = COALESCE(${isActive ?? null}, "isActive"),
        "updatedAt" = NOW()
      WHERE id = ${jobId}
    `;

    if (Array.isArray(skills)) {
      await sql`DELETE FROM job_skills WHERE "jobId" = ${jobId}`;
      for (const sk of skills as { name: string; importance?: string }[]) {
        if (!sk.name?.trim()) continue;
        const skillId = await upsertSkillByName(sk.name.trim());
        const { newId } = await import('@/lib/db/ids');
        await sql`
          INSERT INTO job_skills (id, "jobId", "skillId", importance)
          VALUES (${newId('js')}, ${jobId}, ${skillId}, ${sk.importance || 'must-have'})
        `;
      }
    }

    try {
      await refreshJobEmbedding(jobId);
    } catch (e) {
      console.warn('Embedding update failed', e);
    }

    const job = await getJobById(jobId);
    return NextResponse.json({ job });
  } catch (error) {
    console.error('PUT job error:', error);
    return NextResponse.json({ error: 'Failed to update job' }, { status: 500 });
  }
}

export async function DELETE(_request: Request, { params }: RouteParams) {
  try {
    const user = requireRole(await getCurrentUser(), ['employer', 'admin']);
    if (!user) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const { id } = await params;
    const jobId = id;

    if (!(await employerCanManageJob(user, jobId))) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    await sql`DELETE FROM applications WHERE "jobId" = ${jobId}`;
    await sql`DELETE FROM job_skills WHERE "jobId" = ${jobId}`;
    await sql`DELETE FROM jobs WHERE id = ${jobId}`;

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('DELETE job error:', error);
    return NextResponse.json({ error: 'Failed to delete job' }, { status: 500 });
  }
}
