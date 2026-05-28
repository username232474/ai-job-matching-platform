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
  upsertSkillByName,
  refreshUserProfileEmbedding,
  getProfileEmbedding,
} from '@/lib/jobs/service';
import { toMatchScore } from '@/lib/matching/similarity';
import { embeddingFromJson } from '@/lib/matching/embeddings';
import { hybridScore, keywordScore, semanticScore } from '@/lib/search/ranking';
import { logSearchEvent } from '@/lib/search/analytics';
import { getBehavioralScore } from '@/lib/search/behavioral';
import { expandQuery } from '@/lib/search/synonyms';
import { enqueueEmbeddingJob } from '@/lib/queues/embedding-queue';

const sql = neon(process.env.DATABASE_URL!);

export async function GET(request: Request) {
  try {
    const user = await getCurrentUser();
    const { searchParams } = new URL(request.url);
    const rawSearch = searchParams.get('search') ?? '';
    const location = searchParams.get('location') ?? '';
    const jobType = searchParams.get('jobType') ?? '';
    const experienceLevel = searchParams.get('experienceLevel') ?? '';
    const salaryMin = searchParams.get('salaryMin');
    const remoteOnly = searchParams.get('remoteOnly') === 'true';
    const page = Math.max(1, Number(searchParams.get('page') ?? '1') || 1);
    const pageSize = Math.min(50, Math.max(1, Number(searchParams.get('pageSize') ?? '20') || 20));

    // Expand query with synonyms before building the tsquery
    const search = rawSearch ? expandQuery(rawSearch) : '';

    const locationPattern = location ? `%${location}%` : null;
    const salaryMinNum = salaryMin ? Number(salaryMin) : null;
    const offset = (page - 1) * pageSize;

    let rows;

    // Build a single query with all filters pushed to SQL
    if (search && locationPattern && jobType && experienceLevel && salaryMinNum !== null && remoteOnly) {
      rows = await sql`
        SELECT j.*, ep."companyName" as employer_company
        FROM jobs j
        LEFT JOIN employer_profiles ep ON ep.id = j."employerId"
        WHERE j."isActive" = true
          AND to_tsvector('english',
                coalesce(j.title,'') || ' ' ||
                coalesce(j.description,'') || ' ' ||
                coalesce(j.company_name,'')
              ) @@ plainto_tsquery('english', ${search})
          AND j.location ILIKE ${locationPattern}
          AND j."jobType" = ${jobType}
          AND j."experienceLevel" = ${experienceLevel}
          AND coalesce(j."salaryMax", j."salaryMin", 0) >= ${salaryMinNum}
          AND (j."jobType" = 'remote' OR j."workMode" = 'remote' OR lower(j.location) = 'remote')
        ORDER BY j."createdAt" DESC
        LIMIT ${pageSize} OFFSET ${offset}
      `;
    } else if (search && locationPattern && jobType && experienceLevel && salaryMinNum !== null) {
      rows = await sql`
        SELECT j.*, ep."companyName" as employer_company
        FROM jobs j
        LEFT JOIN employer_profiles ep ON ep.id = j."employerId"
        WHERE j."isActive" = true
          AND to_tsvector('english',
                coalesce(j.title,'') || ' ' ||
                coalesce(j.description,'') || ' ' ||
                coalesce(j.company_name,'')
              ) @@ plainto_tsquery('english', ${search})
          AND j.location ILIKE ${locationPattern}
          AND j."jobType" = ${jobType}
          AND j."experienceLevel" = ${experienceLevel}
          AND coalesce(j."salaryMax", j."salaryMin", 0) >= ${salaryMinNum}
        ORDER BY j."createdAt" DESC
        LIMIT ${pageSize} OFFSET ${offset}
      `;
    } else if (search && locationPattern && jobType && experienceLevel) {
      rows = await sql`
        SELECT j.*, ep."companyName" as employer_company
        FROM jobs j
        LEFT JOIN employer_profiles ep ON ep.id = j."employerId"
        WHERE j."isActive" = true
          AND to_tsvector('english',
                coalesce(j.title,'') || ' ' ||
                coalesce(j.description,'') || ' ' ||
                coalesce(j.company_name,'')
              ) @@ plainto_tsquery('english', ${search})
          AND j.location ILIKE ${locationPattern}
          AND j."jobType" = ${jobType}
          AND j."experienceLevel" = ${experienceLevel}
        ORDER BY j."createdAt" DESC
        LIMIT ${pageSize} OFFSET ${offset}
      `;
    } else if (search && locationPattern && jobType) {
      rows = await sql`
        SELECT j.*, ep."companyName" as employer_company
        FROM jobs j
        LEFT JOIN employer_profiles ep ON ep.id = j."employerId"
        WHERE j."isActive" = true
          AND to_tsvector('english',
                coalesce(j.title,'') || ' ' ||
                coalesce(j.description,'') || ' ' ||
                coalesce(j.company_name,'')
              ) @@ plainto_tsquery('english', ${search})
          AND j.location ILIKE ${locationPattern}
          AND j."jobType" = ${jobType}
        ORDER BY j."createdAt" DESC
        LIMIT ${pageSize} OFFSET ${offset}
      `;
    } else if (search && locationPattern && experienceLevel) {
      rows = await sql`
        SELECT j.*, ep."companyName" as employer_company
        FROM jobs j
        LEFT JOIN employer_profiles ep ON ep.id = j."employerId"
        WHERE j."isActive" = true
          AND to_tsvector('english',
                coalesce(j.title,'') || ' ' ||
                coalesce(j.description,'') || ' ' ||
                coalesce(j.company_name,'')
              ) @@ plainto_tsquery('english', ${search})
          AND j.location ILIKE ${locationPattern}
          AND j."experienceLevel" = ${experienceLevel}
        ORDER BY j."createdAt" DESC
        LIMIT ${pageSize} OFFSET ${offset}
      `;
    } else if (search && locationPattern && salaryMinNum !== null) {
      rows = await sql`
        SELECT j.*, ep."companyName" as employer_company
        FROM jobs j
        LEFT JOIN employer_profiles ep ON ep.id = j."employerId"
        WHERE j."isActive" = true
          AND to_tsvector('english',
                coalesce(j.title,'') || ' ' ||
                coalesce(j.description,'') || ' ' ||
                coalesce(j.company_name,'')
              ) @@ plainto_tsquery('english', ${search})
          AND j.location ILIKE ${locationPattern}
          AND coalesce(j."salaryMax", j."salaryMin", 0) >= ${salaryMinNum}
        ORDER BY j."createdAt" DESC
        LIMIT ${pageSize} OFFSET ${offset}
      `;
    } else if (search && locationPattern) {
      rows = await sql`
        SELECT j.*, ep."companyName" as employer_company
        FROM jobs j
        LEFT JOIN employer_profiles ep ON ep.id = j."employerId"
        WHERE j."isActive" = true
          AND to_tsvector('english',
                coalesce(j.title,'') || ' ' ||
                coalesce(j.description,'') || ' ' ||
                coalesce(j.company_name,'')
              ) @@ plainto_tsquery('english', ${search})
          AND j.location ILIKE ${locationPattern}
        ORDER BY j."createdAt" DESC
        LIMIT ${pageSize} OFFSET ${offset}
      `;
    } else if (search && jobType && experienceLevel && salaryMinNum !== null) {
      rows = await sql`
        SELECT j.*, ep."companyName" as employer_company
        FROM jobs j
        LEFT JOIN employer_profiles ep ON ep.id = j."employerId"
        WHERE j."isActive" = true
          AND to_tsvector('english',
                coalesce(j.title,'') || ' ' ||
                coalesce(j.description,'') || ' ' ||
                coalesce(j.company_name,'')
              ) @@ plainto_tsquery('english', ${search})
          AND j."jobType" = ${jobType}
          AND j."experienceLevel" = ${experienceLevel}
          AND coalesce(j."salaryMax", j."salaryMin", 0) >= ${salaryMinNum}
        ORDER BY j."createdAt" DESC
        LIMIT ${pageSize} OFFSET ${offset}
      `;
    } else if (search && jobType && experienceLevel) {
      rows = await sql`
        SELECT j.*, ep."companyName" as employer_company
        FROM jobs j
        LEFT JOIN employer_profiles ep ON ep.id = j."employerId"
        WHERE j."isActive" = true
          AND to_tsvector('english',
                coalesce(j.title,'') || ' ' ||
                coalesce(j.description,'') || ' ' ||
                coalesce(j.company_name,'')
              ) @@ plainto_tsquery('english', ${search})
          AND j."jobType" = ${jobType}
          AND j."experienceLevel" = ${experienceLevel}
        ORDER BY j."createdAt" DESC
        LIMIT ${pageSize} OFFSET ${offset}
      `;
    } else if (search && jobType) {
      rows = await sql`
        SELECT j.*, ep."companyName" as employer_company
        FROM jobs j
        LEFT JOIN employer_profiles ep ON ep.id = j."employerId"
        WHERE j."isActive" = true
          AND to_tsvector('english',
                coalesce(j.title,'') || ' ' ||
                coalesce(j.description,'') || ' ' ||
                coalesce(j.company_name,'')
              ) @@ plainto_tsquery('english', ${search})
          AND j."jobType" = ${jobType}
        ORDER BY j."createdAt" DESC
        LIMIT ${pageSize} OFFSET ${offset}
      `;
    } else if (search && experienceLevel) {
      rows = await sql`
        SELECT j.*, ep."companyName" as employer_company
        FROM jobs j
        LEFT JOIN employer_profiles ep ON ep.id = j."employerId"
        WHERE j."isActive" = true
          AND to_tsvector('english',
                coalesce(j.title,'') || ' ' ||
                coalesce(j.description,'') || ' ' ||
                coalesce(j.company_name,'')
              ) @@ plainto_tsquery('english', ${search})
          AND j."experienceLevel" = ${experienceLevel}
        ORDER BY j."createdAt" DESC
        LIMIT ${pageSize} OFFSET ${offset}
      `;
    } else if (search && salaryMinNum !== null) {
      rows = await sql`
        SELECT j.*, ep."companyName" as employer_company
        FROM jobs j
        LEFT JOIN employer_profiles ep ON ep.id = j."employerId"
        WHERE j."isActive" = true
          AND to_tsvector('english',
                coalesce(j.title,'') || ' ' ||
                coalesce(j.description,'') || ' ' ||
                coalesce(j.company_name,'')
              ) @@ plainto_tsquery('english', ${search})
          AND coalesce(j."salaryMax", j."salaryMin", 0) >= ${salaryMinNum}
        ORDER BY j."createdAt" DESC
        LIMIT ${pageSize} OFFSET ${offset}
      `;
    } else if (search && remoteOnly) {
      rows = await sql`
        SELECT j.*, ep."companyName" as employer_company
        FROM jobs j
        LEFT JOIN employer_profiles ep ON ep.id = j."employerId"
        WHERE j."isActive" = true
          AND to_tsvector('english',
                coalesce(j.title,'') || ' ' ||
                coalesce(j.description,'') || ' ' ||
                coalesce(j.company_name,'')
              ) @@ plainto_tsquery('english', ${search})
          AND (j."jobType" = 'remote' OR j."workMode" = 'remote' OR lower(j.location) = 'remote')
        ORDER BY j."createdAt" DESC
        LIMIT ${pageSize} OFFSET ${offset}
      `;
    } else if (search) {
      rows = await sql`
        SELECT j.*, ep."companyName" as employer_company
        FROM jobs j
        LEFT JOIN employer_profiles ep ON ep.id = j."employerId"
        WHERE j."isActive" = true
          AND to_tsvector('english',
                coalesce(j.title,'') || ' ' ||
                coalesce(j.description,'') || ' ' ||
                coalesce(j.company_name,'')
              ) @@ plainto_tsquery('english', ${search})
        ORDER BY j."createdAt" DESC
        LIMIT ${pageSize} OFFSET ${offset}
      `;
    } else if (locationPattern && jobType && experienceLevel && salaryMinNum !== null && remoteOnly) {
      rows = await sql`
        SELECT j.*, ep."companyName" as employer_company
        FROM jobs j
        LEFT JOIN employer_profiles ep ON ep.id = j."employerId"
        WHERE j."isActive" = true
          AND j.location ILIKE ${locationPattern}
          AND j."jobType" = ${jobType}
          AND j."experienceLevel" = ${experienceLevel}
          AND coalesce(j."salaryMax", j."salaryMin", 0) >= ${salaryMinNum}
          AND (j."jobType" = 'remote' OR j."workMode" = 'remote' OR lower(j.location) = 'remote')
        ORDER BY j."createdAt" DESC
        LIMIT ${pageSize} OFFSET ${offset}
      `;
    } else if (locationPattern && jobType && experienceLevel && salaryMinNum !== null) {
      rows = await sql`
        SELECT j.*, ep."companyName" as employer_company
        FROM jobs j
        LEFT JOIN employer_profiles ep ON ep.id = j."employerId"
        WHERE j."isActive" = true
          AND j.location ILIKE ${locationPattern}
          AND j."jobType" = ${jobType}
          AND j."experienceLevel" = ${experienceLevel}
          AND coalesce(j."salaryMax", j."salaryMin", 0) >= ${salaryMinNum}
        ORDER BY j."createdAt" DESC
        LIMIT ${pageSize} OFFSET ${offset}
      `;
    } else if (locationPattern && jobType && experienceLevel) {
      rows = await sql`
        SELECT j.*, ep."companyName" as employer_company
        FROM jobs j
        LEFT JOIN employer_profiles ep ON ep.id = j."employerId"
        WHERE j."isActive" = true
          AND j.location ILIKE ${locationPattern}
          AND j."jobType" = ${jobType}
          AND j."experienceLevel" = ${experienceLevel}
        ORDER BY j."createdAt" DESC
        LIMIT ${pageSize} OFFSET ${offset}
      `;
    } else if (locationPattern && jobType) {
      rows = await sql`
        SELECT j.*, ep."companyName" as employer_company
        FROM jobs j
        LEFT JOIN employer_profiles ep ON ep.id = j."employerId"
        WHERE j."isActive" = true
          AND j.location ILIKE ${locationPattern}
          AND j."jobType" = ${jobType}
        ORDER BY j."createdAt" DESC
        LIMIT ${pageSize} OFFSET ${offset}
      `;
    } else if (locationPattern && experienceLevel) {
      rows = await sql`
        SELECT j.*, ep."companyName" as employer_company
        FROM jobs j
        LEFT JOIN employer_profiles ep ON ep.id = j."employerId"
        WHERE j."isActive" = true
          AND j.location ILIKE ${locationPattern}
          AND j."experienceLevel" = ${experienceLevel}
        ORDER BY j."createdAt" DESC
        LIMIT ${pageSize} OFFSET ${offset}
      `;
    } else if (locationPattern && salaryMinNum !== null) {
      rows = await sql`
        SELECT j.*, ep."companyName" as employer_company
        FROM jobs j
        LEFT JOIN employer_profiles ep ON ep.id = j."employerId"
        WHERE j."isActive" = true
          AND j.location ILIKE ${locationPattern}
          AND coalesce(j."salaryMax", j."salaryMin", 0) >= ${salaryMinNum}
        ORDER BY j."createdAt" DESC
        LIMIT ${pageSize} OFFSET ${offset}
      `;
    } else if (locationPattern && remoteOnly) {
      rows = await sql`
        SELECT j.*, ep."companyName" as employer_company
        FROM jobs j
        LEFT JOIN employer_profiles ep ON ep.id = j."employerId"
        WHERE j."isActive" = true
          AND j.location ILIKE ${locationPattern}
          AND (j."jobType" = 'remote' OR j."workMode" = 'remote' OR lower(j.location) = 'remote')
        ORDER BY j."createdAt" DESC
        LIMIT ${pageSize} OFFSET ${offset}
      `;
    } else if (locationPattern) {
      rows = await sql`
        SELECT j.*, ep."companyName" as employer_company
        FROM jobs j
        LEFT JOIN employer_profiles ep ON ep.id = j."employerId"
        WHERE j."isActive" = true
          AND j.location ILIKE ${locationPattern}
        ORDER BY j."createdAt" DESC
        LIMIT ${pageSize} OFFSET ${offset}
      `;
    } else if (jobType && experienceLevel && salaryMinNum !== null) {
      rows = await sql`
        SELECT j.*, ep."companyName" as employer_company
        FROM jobs j
        LEFT JOIN employer_profiles ep ON ep.id = j."employerId"
        WHERE j."isActive" = true
          AND j."jobType" = ${jobType}
          AND j."experienceLevel" = ${experienceLevel}
          AND coalesce(j."salaryMax", j."salaryMin", 0) >= ${salaryMinNum}
        ORDER BY j."createdAt" DESC
        LIMIT ${pageSize} OFFSET ${offset}
      `;
    } else if (jobType && experienceLevel) {
      rows = await sql`
        SELECT j.*, ep."companyName" as employer_company
        FROM jobs j
        LEFT JOIN employer_profiles ep ON ep.id = j."employerId"
        WHERE j."isActive" = true
          AND j."jobType" = ${jobType}
          AND j."experienceLevel" = ${experienceLevel}
        ORDER BY j."createdAt" DESC
        LIMIT ${pageSize} OFFSET ${offset}
      `;
    } else if (jobType && salaryMinNum !== null) {
      rows = await sql`
        SELECT j.*, ep."companyName" as employer_company
        FROM jobs j
        LEFT JOIN employer_profiles ep ON ep.id = j."employerId"
        WHERE j."isActive" = true
          AND j."jobType" = ${jobType}
          AND coalesce(j."salaryMax", j."salaryMin", 0) >= ${salaryMinNum}
        ORDER BY j."createdAt" DESC
        LIMIT ${pageSize} OFFSET ${offset}
      `;
    } else if (jobType && remoteOnly) {
      rows = await sql`
        SELECT j.*, ep."companyName" as employer_company
        FROM jobs j
        LEFT JOIN employer_profiles ep ON ep.id = j."employerId"
        WHERE j."isActive" = true
          AND j."jobType" = ${jobType}
          AND (j."jobType" = 'remote' OR j."workMode" = 'remote' OR lower(j.location) = 'remote')
        ORDER BY j."createdAt" DESC
        LIMIT ${pageSize} OFFSET ${offset}
      `;
    } else if (jobType) {
      rows = await sql`
        SELECT j.*, ep."companyName" as employer_company
        FROM jobs j
        LEFT JOIN employer_profiles ep ON ep.id = j."employerId"
        WHERE j."isActive" = true
          AND j."jobType" = ${jobType}
        ORDER BY j."createdAt" DESC
        LIMIT ${pageSize} OFFSET ${offset}
      `;
    } else if (experienceLevel && salaryMinNum !== null) {
      rows = await sql`
        SELECT j.*, ep."companyName" as employer_company
        FROM jobs j
        LEFT JOIN employer_profiles ep ON ep.id = j."employerId"
        WHERE j."isActive" = true
          AND j."experienceLevel" = ${experienceLevel}
          AND coalesce(j."salaryMax", j."salaryMin", 0) >= ${salaryMinNum}
        ORDER BY j."createdAt" DESC
        LIMIT ${pageSize} OFFSET ${offset}
      `;
    } else if (experienceLevel && remoteOnly) {
      rows = await sql`
        SELECT j.*, ep."companyName" as employer_company
        FROM jobs j
        LEFT JOIN employer_profiles ep ON ep.id = j."employerId"
        WHERE j."isActive" = true
          AND j."experienceLevel" = ${experienceLevel}
          AND (j."jobType" = 'remote' OR j."workMode" = 'remote' OR lower(j.location) = 'remote')
        ORDER BY j."createdAt" DESC
        LIMIT ${pageSize} OFFSET ${offset}
      `;
    } else if (experienceLevel) {
      rows = await sql`
        SELECT j.*, ep."companyName" as employer_company
        FROM jobs j
        LEFT JOIN employer_profiles ep ON ep.id = j."employerId"
        WHERE j."isActive" = true
          AND j."experienceLevel" = ${experienceLevel}
        ORDER BY j."createdAt" DESC
        LIMIT ${pageSize} OFFSET ${offset}
      `;
    } else if (salaryMinNum !== null && remoteOnly) {
      rows = await sql`
        SELECT j.*, ep."companyName" as employer_company
        FROM jobs j
        LEFT JOIN employer_profiles ep ON ep.id = j."employerId"
        WHERE j."isActive" = true
          AND coalesce(j."salaryMax", j."salaryMin", 0) >= ${salaryMinNum}
          AND (j."jobType" = 'remote' OR j."workMode" = 'remote' OR lower(j.location) = 'remote')
        ORDER BY j."createdAt" DESC
        LIMIT ${pageSize} OFFSET ${offset}
      `;
    } else if (salaryMinNum !== null) {
      rows = await sql`
        SELECT j.*, ep."companyName" as employer_company
        FROM jobs j
        LEFT JOIN employer_profiles ep ON ep.id = j."employerId"
        WHERE j."isActive" = true
          AND coalesce(j."salaryMax", j."salaryMin", 0) >= ${salaryMinNum}
        ORDER BY j."createdAt" DESC
        LIMIT ${pageSize} OFFSET ${offset}
      `;
    } else if (remoteOnly) {
      rows = await sql`
        SELECT j.*, ep."companyName" as employer_company
        FROM jobs j
        LEFT JOIN employer_profiles ep ON ep.id = j."employerId"
        WHERE j."isActive" = true
          AND (j."jobType" = 'remote' OR j."workMode" = 'remote' OR lower(j.location) = 'remote')
        ORDER BY j."createdAt" DESC
        LIMIT ${pageSize} OFFSET ${offset}
      `;
    } else {
      rows = await sql`
        SELECT j.*, ep."companyName" as employer_company
        FROM jobs j
        LEFT JOIN employer_profiles ep ON ep.id = j."employerId"
        WHERE j."isActive" = true
        ORDER BY j."createdAt" DESC
        LIMIT ${pageSize} OFFSET ${offset}
      `;
    }

    let profileEmbedding: number[] | null = null;
    if (user?.role?.toUpperCase().includes('SEEKER')) {
      try {
        profileEmbedding = await getProfileEmbedding(user.id);
        if (!profileEmbedding) {
          profileEmbedding = await refreshUserProfileEmbedding(user.id);
        }
      } catch {
        profileEmbedding = null;
      }
    }

    const scored = await Promise.all(
      rows.map(async (row) => {
        const skills = await getJobSkills(String(row.id));
        const job = mapJobRow(row as Record<string, unknown>, skills);

        const text = `${job.title} ${job.companyName} ${job.description ?? ''} ${job.location ?? ''}`;
        const k = keywordScore(rawSearch, text);
        const jEmb = embeddingFromJson(row.jobEmbedding as string | null | undefined);
        const s = semanticScore(profileEmbedding, jEmb);
        const b = await getBehavioralScore(user?.id, String(row.id));
        const final = hybridScore({ semantic: s, keyword: k, behavioral: b });

        job.matchScore = toMatchScore(final);

        return { job, final };
      })
    );

    scored.sort((a, b) => b.final - a.final);

    const total = scored.length;
    const paged = scored.map((x) => x.job);

    // Log search analytics (fire-and-forget)
    logSearchEvent({
      userId: user?.id ?? null,
      query: rawSearch,
      filters: { location, jobType, experienceLevel, salaryMin, remoteOnly },
      resultCount: total,
      page,
    });

    return NextResponse.json({ jobs: paged, total, page, pageSize });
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

    // Enqueue embedding generation through the queue stub
    await enqueueEmbeddingJob({ type: 'job', id: jobId });

    const { getJobById } = await import('@/lib/jobs/service');
    const job = await getJobById(jobId);
    return NextResponse.json({ job }, { status: 201 });
  } catch (error) {
    console.error('POST jobs error:', error);
    return NextResponse.json({ error: 'Failed to create job' }, { status: 500 });
  }
}
