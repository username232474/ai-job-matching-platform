import { neon } from '@neondatabase/serverless';
import { NextResponse } from 'next/server';
import { getCurrentUser, requireRole } from '@/lib/auth/get-user';
import {
  getJobById,
  refreshJobEmbedding,
  upsertSkillByName,
} from '@/lib/jobs/service';

const sql = neon(process.env.DATABASE_URL!);

type RouteParams = { params: Promise<{ id: string }> };

export async function GET(_request: Request, { params }: RouteParams) {
  try {
    const { id } = await params;
    const jobId = parseInt(id, 10);
    if (Number.isNaN(jobId)) {
      return NextResponse.json({ error: 'Invalid job id' }, { status: 400 });
    }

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
    const jobId = parseInt(id, 10);
    const existing = await getJobById(jobId);
    if (!existing) {
      return NextResponse.json({ error: 'Job not found' }, { status: 404 });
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
        salary_min = COALESCE(${salaryMin ?? null}, salary_min),
        salary_max = COALESCE(${salaryMax ?? null}, salary_max),
        job_type = COALESCE(${jobType ?? null}, job_type),
        experience_level = COALESCE(${experienceLevel ?? null}, experience_level),
        application_deadline = COALESCE(${applicationDeadline ?? null}, application_deadline),
        is_active = COALESCE(${isActive ?? null}, is_active),
        updated_at = NOW()
      WHERE id = ${jobId}
    `;

    if (Array.isArray(skills)) {
      await sql`DELETE FROM job_skills WHERE job_id = ${jobId}`;
      for (const sk of skills as { name: string; importance?: string }[]) {
        if (!sk.name?.trim()) continue;
        const skillId = await upsertSkillByName(sk.name.trim());
        await sql`
          INSERT INTO job_skills (job_id, skill_id, importance)
          VALUES (${jobId}, ${skillId}, ${sk.importance || 'must-have'})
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
    const jobId = parseInt(id, 10);

    await sql`DELETE FROM job_skills WHERE job_id = ${jobId}`;
    await sql`DELETE FROM jobs WHERE id = ${jobId}`;

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('DELETE job error:', error);
    return NextResponse.json({ error: 'Failed to delete job' }, { status: 500 });
  }
}
