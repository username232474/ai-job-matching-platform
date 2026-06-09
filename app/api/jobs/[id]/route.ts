export const runtime = 'nodejs';

import { neon } from '@neondatabase/serverless';
import { NextResponse } from 'next/server';
import { getCurrentUser, requireRole } from '@backend/lib/auth/get-user';
import { getJobById, upsertSkillByName } from '@backend/lib/jobs/service';
import { canonicalizeSkillName } from '@backend/lib/skills/canonicalizer';
import { checkJobAccess } from '@backend/lib/jobs/employer-access';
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
    const jobId = Number(id);
    const canManage = await checkJobAccess(jobId, Number(user.id), user.role);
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
        salary_min = ${salaryMin ?? null},
        salary_max = ${salaryMax ?? null},
        job_type = ${jobType ?? 'full-time'},
        experience_level = ${experienceLevel ?? 'mid'},
        application_deadline = ${applicationDeadline ?? null},
        is_active = ${isActive !== false},
        updated_at = NOW()
      WHERE id = ${jobId}
    `;

    // Update skills if provided
    if (Array.isArray(skills)) {
      await sql`DELETE FROM job_skills WHERE job_id = ${jobId}`;
      for (const sk of skills as { name: string; importance?: string }[]) {
        if (!sk.name?.trim()) continue;
        const canonicalSkill = canonicalizeSkillName(sk.name.trim());
        const skillId = await upsertSkillByName(canonicalSkill);
        const jsId = newId('js');
        await sql`
          INSERT INTO job_skills (id, job_id, skill_id, importance)
          VALUES (${jsId}, ${jobId}, ${skillId}, ${sk.importance || 'must-have'})
        `;
      }
    }

    const job = await getJobById(String(jobId));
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
    const jobId = Number(id);
    const canManage = await checkJobAccess(jobId, Number(user.id), user.role);
    if (!canManage) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    await sql`DELETE FROM job_skills WHERE job_id = ${jobId}`;
    await sql`DELETE FROM applications WHERE job_id = ${jobId}`;
    await sql`DELETE FROM saved_jobs WHERE job_id = ${jobId}`;
    await sql`DELETE FROM jobs WHERE id = ${jobId}`;

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('DELETE /api/jobs/[id] error:', error);
    return NextResponse.json({ error: 'Failed to delete job' }, { status: 500 });
  }
}
