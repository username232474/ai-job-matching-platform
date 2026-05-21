export const runtime = 'nodejs';
export const maxDuration = 60;

import { neon } from '@neondatabase/serverless';
import { NextResponse } from 'next/server';
import { getCurrentUser, requireRole } from '@/lib/auth/get-user';
import { mapJobRow } from '@/lib/jobs/serialize';
import { newId } from '@/lib/db/ids';
import { getOrCreateEmployerProfileId } from '@/lib/jobs/employer';
import {
  getJobSkills,
  refreshJobEmbedding,
  upsertSkillByName,
  refreshUserProfileEmbedding,
  getProfileEmbedding,
} from '@/lib/jobs/service';
import { cosineSimilarity, toMatchScore } from '@/lib/matching/similarity';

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
      SELECT j.*, ep."companyName" as employer_company
      FROM jobs j
      LEFT JOIN employer_profiles ep ON ep.id = j."employerId"
      WHERE j."isActive" = true
      ORDER BY j."createdAt" DESC
    `;

    if (search) {
      const q = search.toLowerCase();
      rows = rows.filter(
        (r) =>
          String(r.title).toLowerCase().includes(q) ||
          String(r.description ?? '').toLowerCase().includes(q) ||
          String(r.company_name ?? '').toLowerCase().includes(q)
      );
    }
    if (location) {
      const loc = location.toLowerCase();
      rows = rows.filter((r) => String(r.location ?? '').toLowerCase().includes(loc));
    }
    if (jobType) rows = rows.filter((r) => r.jobType === jobType);
    if (experienceLevel) rows = rows.filter((r) => r.experienceLevel === experienceLevel);
    if (salaryMin) {
      const min = Number(salaryMin);
      rows = rows.filter((r) => (r.salaryMax ?? r.salaryMin ?? 0) >= min);
    }
    if (remoteOnly) {
      rows = rows.filter(
        (r) => r.jobType === 'remote' || r.workMode === 'remote' || String(r.location ?? '').toLowerCase() === 'remote'
      );
    }

    let profileEmbedding: number[] | null = null;
    if (user?.role === 'job_seeker') {
      try {
        profileEmbedding = await getProfileEmbedding(user.id);
        if (!profileEmbedding) {
          profileEmbedding = await refreshUserProfileEmbedding(user.id);
        }
      } catch {
        profileEmbedding = null;
      }
    }

    const jobs = await Promise.all(
      rows.map(async (row) => {
        const skills = await getJobSkills(String(row.id));
        const job = mapJobRow(row as Record<string, unknown>, skills);
        if (profileEmbedding && row.jobEmbedding) {
          const { embeddingFromJson } = await import('@/lib/matching/embeddings');
          const jobEmb = embeddingFromJson(row.jobEmbedding as string);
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

    const employerProfileId = await getOrCreateEmployerProfileId(
      user.id,
      companyName || user.name
    );
    const jobId = newId('job');
    await sql`
      INSERT INTO jobs (
        id, "employerId", title, company_name, description, location,
        "salaryMin", "salaryMax", "jobType", "experienceLevel",
        "applicationDeadline", "isActive", "updatedAt"
      ) VALUES (
        ${jobId}, ${employerProfileId}, ${title}, ${companyName || user.name}, ${description}, ${location || ''},
        ${salaryMin ?? null}, ${salaryMax ?? null}, ${jobType || 'full-time'},
        ${experienceLevel || 'mid'}, ${applicationDeadline || null}, true, NOW()
      )
    `;

    for (const sk of skills as { name: string; importance?: string }[]) {
      if (!sk.name?.trim()) continue;
      const skillId = await upsertSkillByName(sk.name.trim());
      const jsId = newId('js');
      await sql`
        INSERT INTO job_skills (id, "jobId", "skillId", importance)
        VALUES (${jsId}, ${jobId}, ${skillId}, ${sk.importance || 'must-have'})
      `;
    }

    try {
      await refreshJobEmbedding(jobId);
    } catch (e) {
      console.warn('Embedding refresh failed for job', jobId, e);
    }

    const { getJobById } = await import('@/lib/jobs/service');
    const job = await getJobById(jobId);
    return NextResponse.json({ job }, { status: 201 });
  } catch (error) {
    console.error('POST jobs error:', error);
    return NextResponse.json({ error: 'Failed to create job' }, { status: 500 });
  }
}
