export const runtime = 'nodejs';

import { sql } from '@backend/lib/db/client';
import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import jwt from 'jsonwebtoken';
import { randomUUID } from 'crypto';
import { newId } from '@backend/lib/db/ids';
import { protectAPI } from '@backend/lib/middleware/api-protection';

const SECRET = process.env.JWT_SECRET || 'secret';

async function getUser() {
  const token = (await cookies()).get('auth_token')?.value;
  if (!token) return null;
  try { return jwt.verify(token, SECRET) as { id: string; role: string }; }
  catch { return null; }
}

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');
    const search = (searchParams.get('search') ?? '').trim();
    const location = (searchParams.get('location') ?? '').trim();
    const jobType = (searchParams.get('jobType') ?? '').trim();
    const experienceLevel = (searchParams.get('experienceLevel') ?? '').trim();
    const salaryMin = searchParams.get('salaryMin');
    const limitParam = searchParams.get('limit');
    const limit = limitParam ? Math.min(100, Math.max(1, parseInt(limitParam, 10) || 20)) : null;
    const page = Math.max(1, parseInt(searchParams.get('page') ?? '1', 10));
    const pageSize = Math.min(50, Math.max(1, parseInt(searchParams.get('pageSize') ?? '9', 10)));
    const includeMatch = searchParams.get('includeMatch') === '1';

    // Single job by ID
    if (id) {
      const result = await sql`
        SELECT j.*, ep."companyName" as company, ep."companyName" as employer_company
        FROM jobs j
        LEFT JOIN employer_profiles ep ON ep.id = j."employerId"
        WHERE j.id = ${id}
      `;
      if (!result.length) return NextResponse.json({ error: 'Job not found' }, { status: 404 });

      // Get job skills — DB uses camelCase: "jobId", "skillId"
      const skills = await sql`
        SELECT s.id, s.name, js.importance FROM job_skills js
        JOIN skills s ON s.id = js."skillId"
        WHERE js."jobId" = ${id}
      `;
      return NextResponse.json({ job: { ...result[0], skills } });
    }

    // Fetch all active jobs with company names
    const rows = await sql`
      SELECT j.*, ep."companyName" as company, ep."companyName" as employer_company
      FROM jobs j
      LEFT JOIN employer_profiles ep ON ep.id = j."employerId"
      WHERE j."isActive" = true
      ORDER BY j."createdAt" DESC
    `;

    let jobs = rows as Record<string, unknown>[];

    // JS-side filtering (avoids Neon null-param issues)
    if (search) {
      const q = search.toLowerCase();
      jobs = jobs.filter(j =>
        String(j.title ?? '').toLowerCase().includes(q) ||
        String(j.description ?? '').toLowerCase().includes(q) ||
        String(j.company ?? '').toLowerCase().includes(q)
      );
    }
    if (location) {
      const loc = location.toLowerCase();
      jobs = jobs.filter(j => String(j.location ?? '').toLowerCase().includes(loc));
    }
    if (jobType) {
      jobs = jobs.filter(j => String(j.jobType ?? '') === jobType);
    }
    if (experienceLevel) {
      jobs = jobs.filter(j => String(j.experienceLevel ?? '') === experienceLevel);
    }
    if (salaryMin) {
      const min = parseInt(salaryMin, 10);
      jobs = jobs.filter(j => Number(j.salaryMin ?? 0) >= min);
    }
    if (limit) {
      jobs = jobs.slice(0, limit);
    }

    const total = jobs.length;
    const totalPages = Math.ceil(total / pageSize);
    const paginated = jobs.slice((page - 1) * pageSize, page * pageSize);

    // Map to consistent shape for frontend — DB columns are camelCase
    let mapped = paginated.map(j => ({
      id: j.id,
      title: j.title,
      companyName: j.company ?? j.employer_company ?? 'Company',
      company: j.company ?? j.employer_company ?? 'Company',
      location: j.location,
      jobType: j.jobType,
      job_type: j.jobType,
      experienceLevel: j.experienceLevel,
      experience_level: j.experienceLevel,
      salaryMin: j.salaryMin,
      salaryMax: j.salaryMax,
      salary_min: j.salaryMin,
      salary_max: j.salaryMax,
      description: j.description,
      isActive: j.isActive,
      is_active: j.isActive,
      applicationDeadline: j.applicationDeadline,
      createdAt: j.createdAt,
      created_at: j.createdAt,
      employerId: j.employerId,
      jobEmbedding: j.jobEmbedding,
      job_embedding: j.jobEmbedding,
    })) as Array<Record<string, unknown> & { matchScore?: number; matchExplanation?: unknown }>;

    const user = await getUser();
    const isJobSeeker =
      includeMatch &&
      user &&
      (user.role === 'job_seeker' || user.role.toLowerCase().includes('seeker'));

    if (isJobSeeker) {
      const { explainJobMatch } = await import('@backend/lib/matching/explain');
      mapped = await Promise.all(
        mapped.map(async (job) => {
          try {
            const explanation = await explainJobMatch(user!.id, job as Record<string, unknown>);
            if (!explanation) return job;
            return {
              ...job,
              matchScore: explanation.matchScore,
              matchExplanation: explanation,
            };
          } catch {
            return job;
          }
        })
      );
      mapped.sort(
        (a, b) => Number((b as { matchScore?: number }).matchScore ?? 0) - Number((a as { matchScore?: number }).matchScore ?? 0)
      );
    }

    return NextResponse.json({ jobs: mapped, total, page, pageSize, totalPages });
  } catch (error) {
    console.error('GET /api/jobs error:', error);
    return NextResponse.json({ error: 'Failed to fetch jobs' }, { status: 500 });
  }
}

export async function POST(request: Request) {
  // Parse body BEFORE protectAPI — Next.js Request body can only be read once
  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 });
  }

  const protection = await protectAPI(request as never, { rateLimitType: 'api', requireAuth: true });
  if (!protection.authorized) return protection.response!;

  try {
    const user = await getUser();
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    if (user.role !== 'employer' && user.role !== 'admin') return NextResponse.json({ error: 'Employers and admins only' }, { status: 403 });

    // Find or auto-create employer profile
    let empRows = await sql`SELECT id FROM employer_profiles WHERE "userId" = ${user.id} LIMIT 1`;
    if (!empRows.length) {
      // Auto-create missing employer profile
      const epId = newId('emp');
      const userRows = await sql`SELECT name FROM users WHERE id = ${user.id} LIMIT 1`;
      const companyName = String(userRows[0]?.name ?? 'My Company');
      try {
        await sql`
          INSERT INTO employer_profiles (id, "userId", "companyName", "createdAt", "updatedAt")
          VALUES (${epId}, ${user.id}, ${companyName}, NOW(), NOW())
        `;
      } catch {
        // May already exist from a race — ignore
      }
      empRows = await sql`SELECT id FROM employer_profiles WHERE "userId" = ${user.id} LIMIT 1`;
      if (!empRows.length) {
        return NextResponse.json(
          { error: 'Could not create employer profile. Please go to your profile page and save it first.' },
          { status: 400 }
        );
      }
    }

    // Always use employer_profiles.id as the FK — never users.id
    const employerProfileId = String(empRows[0].id);

    const { title, description, location, salaryMin, salaryMax, jobType, experienceLevel, skills, companyName } = body;
    if (!title) return NextResponse.json({ error: 'Title is required' }, { status: 400 });

    // Update company name on the profile if caller provided one
    if (companyName && String(companyName).trim()) {
      await sql`UPDATE employer_profiles SET "companyName" = ${String(companyName).trim()}, "updatedAt" = NOW() WHERE id = ${employerProfileId}`.catch(() => {});
    }

    const jobId = newId('job');

    const [inserted] = await sql`
      INSERT INTO jobs (id, "employerId", title, description, location, "salaryMin", "salaryMax", "jobType", "experienceLevel", "isActive", "createdAt", "updatedAt")
      VALUES (${jobId}, ${employerProfileId}, ${title}, ${description ?? ''}, ${location ?? ''}, ${salaryMin ?? null}, ${salaryMax ?? null}, ${jobType ?? 'full-time'}, ${experienceLevel ?? 'mid'}, true, NOW(), NOW())
      RETURNING id
    `;

    // Insert job skills — all IDs generated upfront, no dynamic imports
    if (Array.isArray(skills)) {
      for (const sk of skills) {
        if (!sk?.name?.trim()) continue;
        let [skill] = await sql`SELECT id FROM skills WHERE name ILIKE ${sk.name.trim()} LIMIT 1`;
        if (!skill) {
          const skId = newId('sk');
          [skill] = await sql`INSERT INTO skills (id, name) VALUES (${skId}, ${sk.name.trim()}) RETURNING id`;
        }
        const jsId = newId('js');
        await sql`
          INSERT INTO job_skills (id, "jobId", "skillId", importance)
          VALUES (${jsId}, ${inserted.id}, ${skill.id}, ${sk.importance || 'must-have'})
          ON CONFLICT DO NOTHING
        `.catch(() => {});
      }
    }

    return NextResponse.json({ success: true, jobId: inserted.id }, { status: 201 });
  } catch (error) {
    console.error('POST /api/jobs error:', error);
    return NextResponse.json({ error: 'Failed to create job', details: String(error) }, { status: 500 });
  }
}
