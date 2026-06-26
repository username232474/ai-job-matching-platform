export const runtime = 'nodejs';

import { sql } from '@backend/lib/db/client';
import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import jwt from 'jsonwebtoken';
import { getJobById, upsertSkillByName } from '@backend/lib/jobs/service';
import { canonicalizeSkillName } from '@backend/lib/skills/canonicalizer';
import { verifyEmployerJobAccess, getEmployerProfileId } from '@backend/lib/jobs/employer-access';
import { newId } from '@backend/lib/db/ids';

const SECRET = process.env.JWT_SECRET || 'secret';

async function getUser() {
  const token = (await cookies()).get('auth_token')?.value;
  if (!token) return null;
  try { return jwt.verify(token, SECRET) as { id: string; role: string }; }
  catch { return null; }
}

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

// PUT — update job (employer who owns it, or admin)
export async function PUT(req: Request, { params }: RouteParams) {
  try {
    const user = await getUser();
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    if (user.role !== 'employer' && user.role !== 'admin') {
      return NextResponse.json({ error: 'Employer access required' }, { status: 403 });
    }

    const { id: jobId } = await params;

    // Admins can edit any job; employers must own it
    if (user.role !== 'admin') {
      const employerProfileId = await getEmployerProfileId(user.id);
      if (!employerProfileId) {
        return NextResponse.json({ error: 'Employer profile not found' }, { status: 403 });
      }
      const canManage = await verifyEmployerJobAccess(jobId, employerProfileId);
      if (!canManage) {
        return NextResponse.json({ error: 'Forbidden — you do not own this job' }, { status: 403 });
      }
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

    // All columns are camelCase in this DB
    await sql`
      UPDATE jobs SET
        title               = ${title},
        description         = ${description ?? ''},
        location            = ${location ?? ''},
        "salaryMin"         = ${salaryMin ?? null},
        "salaryMax"         = ${salaryMax ?? null},
        "jobType"           = ${jobType ?? 'full-time'},
        "experienceLevel"   = ${experienceLevel ?? 'mid'},
        "applicationDeadline" = ${applicationDeadline ?? null},
        "isActive"          = ${isActive !== false},
        "updatedAt"         = NOW()
      WHERE id = ${jobId}
    `;

    // Replace skills if provided
    if (Array.isArray(skills)) {
      await sql`DELETE FROM job_skills WHERE "jobId" = ${jobId}`;
      for (const sk of skills as { name: string; importance?: string }[]) {
        if (!sk.name?.trim()) continue;
        const canonicalSkill = canonicalizeSkillName(sk.name.trim());
        const skillId = await upsertSkillByName(canonicalSkill);
        const jsId = newId('js');
        await sql`
          INSERT INTO job_skills (id, "jobId", "skillId", importance)
          VALUES (${jsId}, ${jobId}, ${skillId}, ${sk.importance || 'must-have'})
          ON CONFLICT DO NOTHING
        `;
      }
    }

    const job = await getJobById(jobId);
    return NextResponse.json({ job });
  } catch (error) {
    console.error('PUT /api/jobs/[id] error:', error);
    return NextResponse.json({ error: 'Failed to update job' }, { status: 500 });
  }
}

// DELETE — delete job (employer who owns it, or admin)
export async function DELETE(_req: Request, { params }: RouteParams) {
  try {
    const user = await getUser();
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    if (user.role !== 'employer' && user.role !== 'admin') {
      return NextResponse.json({ error: 'Employer access required' }, { status: 403 });
    }

    const { id: jobId } = await params;

    if (user.role !== 'admin') {
      const employerProfileId = await getEmployerProfileId(user.id);
      if (!employerProfileId) {
        return NextResponse.json({ error: 'Employer profile not found' }, { status: 403 });
      }
      const canManage = await verifyEmployerJobAccess(jobId, employerProfileId);
      if (!canManage) {
        return NextResponse.json({ error: 'Forbidden — you do not own this job' }, { status: 403 });
      }
    }

    // Delete in FK-safe order
    await sql`DELETE FROM job_skills WHERE "jobId" = ${jobId}`.catch(() => {});
    await sql`DELETE FROM applications WHERE "jobId" = ${jobId}`.catch(() => {});
    await sql`DELETE FROM saved_jobs WHERE "jobId" = ${jobId}`.catch(() => {});
    await sql`DELETE FROM jobs WHERE id = ${jobId}`;

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('DELETE /api/jobs/[id] error:', error);
    return NextResponse.json({ error: 'Failed to delete job' }, { status: 500 });
  }
}
