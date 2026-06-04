export const runtime = 'nodejs';

import { neon } from '@neondatabase/serverless';
import { NextResponse } from 'next/server';
import { getCurrentUser, requireRole } from '@backend/lib/auth/get-user';
import { getJobById, getJobSkills, upsertSkillByName } from '@backend/lib/jobs/service';
import { employerCanManageJob } from '@backend/lib/jobs/employer-access';
import { newId } from '@backend/lib/db/ids';

const sql = neon(process.env.DATABASE_URL!);

type RouteParams = { params: Promise<{ id: string }> };

// GET — job details with skills
export async function GET(_req: Request, { params }: RouteParams) {
  try {
    const { id } = await params;
    const job = await getJobById(id);
    if (!job) {
      return NextResponse.json({ error: 'Job not found' }, { status: 404 });
    }
    return NextResponse.json({ job });
  } catch (error) {
    console.error('GET /api/jobs/[id] error:', error);
    return NextResponse.json({ error: 'Failed to fetch job' }, { status: 500 });
  }
}

// PUT — update job (employer/admin only)
export async function PUT(req: Request, { params }: RouteParams) {
  try {
    const user = requireRole(await getCurrentUser(), ['employer', 'admin']);
    if (!user) {
      return NextResponse.json({ error: 'Employer access required' }, { status: 403 });
    }

    const { id } = await params;
    const canManage = await employerCanManageJob(user, id);
    if (!canManage) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const body = await req.json();
    const {
      title,
      description,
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
        title = ${title},
        description = ${description},
        location = ${location ?? ''},
        "salaryMin" = ${salaryMin ?? null},
        "salaryMax" = ${salaryMax ?? null},
        "jobType" = ${jobType ?? 'full-time'},
        "experienceLevel" = ${experienceLevel ?? 'mid'},
        "applicationDeadline" = ${applicationDeadline ?? null},
        "isActive" = ${isActive !== false},
        "updatedAt" = NOW()
      WHERE id = ${id}
    `;

    // Update skills if provided
    if (Array.isArray(skills)) {
      await sql`DELETE FROM job_skills WHERE "jobId" = ${id}`;
      for (const sk of skills as { name: string; importance?: string }[]) {
        if (!sk.name?.trim()) continue;
        const skillId = await upsertSkillByName(sk.name.trim());
        const jsId = newId('js');
        await sql`
          INSERT INTO job_skills (id, "jobId", "skillId", importance)
          VALUES (${jsId}, ${id}, ${skillId}, ${sk.importance || 'must-have'})
        `;
      }
    }

    const job = await getJobById(id);
    return NextResponse.json({ job });
  } catch (error) {
    console.error('PUT /api/jobs/[id] error:', error);
    return NextResponse.json({ error: 'Failed to update job' }, { status: 500 });
  }
}

// DELETE — delete job (employer/admin only)
export async function DELETE(_req: Request, { params }: RouteParams) {
  try {
    const user = requireRole(await getCurrentUser(), ['employer', 'admin']);
    if (!user) {
      return NextResponse.json({ error: 'Employer access required' }, { status: 403 });
    }

    const { id } = await params;
    const canManage = await employerCanManageJob(user, id);
    if (!canManage) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    await sql`DELETE FROM job_skills WHERE "jobId" = ${id}`;
    await sql`DELETE FROM applications WHERE "jobId" = ${id}`;
    await sql`DELETE FROM saved_jobs WHERE "jobId" = ${id}`;
    await sql`DELETE FROM jobs WHERE id = ${id}`;

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('DELETE /api/jobs/[id] error:', error);
    return NextResponse.json({ error: 'Failed to delete job' }, { status: 500 });
  }
}
