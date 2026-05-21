export const runtime = 'nodejs';
export const maxDuration = 60;

import { neon } from '@neondatabase/serverless';
import { NextResponse } from 'next/server';
import { getCurrentUser, requireRole } from '@/lib/auth/get-user';
import { mapJobRow } from '@/lib/jobs/serialize';
import { getJobSkills, refreshJobEmbedding, upsertSkillByName } from '@/lib/jobs/service';
import { cosineSimilarity, toMatchScore } from '@/lib/matching/similarity';
import { refreshUserProfileEmbedding } from '@/lib/jobs/service';
import { embeddingFromJson } from '@/lib/matching/embeddings';

const sql = neon(process.env.DATABASE_URL!);

export async function GET(request: Request) {
  try {
    const user = await getCurrentUser();
    const { searchParams } = new URL(request.url);
    const search = searchParams.get('search') ?? '';
    const location = searchParams.get('location') ?? '';
    const jobType = searchParams.get('jobType') ?? '';
    const experienceLevel = searchParams.get('experienceLevel') ?? '';
    const salaryMin = searchParams.get('salaryMin');
    const remoteOnly = searchParams.get('remoteOnly') === 'true';

    let rows = await sql`
      SELECT j.*, u.name as employer_name
      FROM jobs j
      LEFT JOIN users u ON u.id = j.employer_id
      WHERE j.is_active = true
      ORDER BY j.created_at DESC
    `;

    if (search) {
      const q = `%${search.toLowerCase()}%`;
      rows = rows.filter(
        (r) =>
          String(r.title).toLowerCase().includes(q.replace(/%/g, '')) ||
          String(r.description ?? '').toLowerCase().includes(q.replace(/%/g, '')) ||
          String(r.company_name ?? r.employer_name ?? '').toLowerCase().includes(q.replace(/%/g, ''))
      );
    }
    if (location) {
      const loc = location.toLowerCase();
      rows = rows.filter((r) => String(r.location ?? '').toLowerCase().includes(loc));
    }
    if (jobType) rows = rows.filter((r) => r.job_type === jobType);
    if (experienceLevel) rows = rows.filter((r) => r.experience_level === experienceLevel);
    if (salaryMin) {
      const min = Number(salaryMin);
      rows = rows.filter((r) => (r.salary_max ?? r.salary_min ?? 0) >= min);
    }
    if (remoteOnly) {
      rows = rows.filter(
        (r) => r.job_type === 'remote' || String(r.location ?? '').toLowerCase() === 'remote'
      );
    }

    let profileEmbedding: number[] | null = null;
    if (user?.role === 'job_seeker') {
      try {
        profileEmbedding = await refreshUserProfileEmbedding(user.id);
      } catch {
        profileEmbedding = null;
      }
    }

    const jobs = await Promise.all(
      rows.map(async (row) => {
        const skills = await getJobSkills(Number(row.id));
        const job = mapJobRow(row as Record<string, unknown>, skills);
        if (profileEmbedding) {
          const jobEmb = embeddingFromJson(row.embedding as string | null);
          if (jobEmb) {
            job.matchScore = toMatchScore(cosineSimilarity(profileEmbedding, jobEmb));
          }
        }
        return job;
      })
    );

    jobs.sort((a, b) => (b.matchScore ?? 0) - (a.matchScore ?? 0));

    return NextResponse.json({ jobs });
  } catch (error) {
    console.error('GET jobs error:', error);
    return NextResponse.json({ error: 'Failed to fetch jobs' }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const user = requireRole(await getCurrentUser(), ['employer', 'admin']);
    if (!user) {
      return NextResponse.json({ error: 'Employer access required' }, { status: 403 });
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
      skills = [],
    } = body;

    if (!title || !description) {
      return NextResponse.json({ error: 'Title and description required' }, { status: 400 });
    }

    const inserted = await sql`
      INSERT INTO jobs (
        employer_id, title, company_name, description, location,
        salary_min, salary_max, job_type, experience_level,
        application_deadline, is_active
      ) VALUES (
        ${user.id}, ${title}, ${companyName || user.name}, ${description}, ${location || ''},
        ${salaryMin ?? null}, ${salaryMax ?? null}, ${jobType || 'full-time'},
        ${experienceLevel || 'mid'}, ${applicationDeadline || null}, true
      )
      RETURNING id
    `;

    const jobId = Number(inserted[0].id);

    for (const sk of skills as { name: string; importance?: string }[]) {
      if (!sk.name?.trim()) continue;
      const skillId = await upsertSkillByName(sk.name.trim());
      await sql`
        INSERT INTO job_skills (job_id, skill_id, importance)
        VALUES (${jobId}, ${skillId}, ${sk.importance || 'must-have'})
      `;
    }

    try {
      await refreshJobEmbedding(jobId);
    } catch (e) {
      console.warn('Embedding refresh failed for job', jobId, e);
    }

    const job = await import('@/lib/jobs/service').then((m) => m.getJobById(jobId));
    return NextResponse.json({ job }, { status: 201 });
  } catch (error) {
    console.error('POST jobs error:', error);
    return NextResponse.json({ error: 'Failed to create job' }, { status: 500 });
  }
}
