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
        SELECT j.*, ep.company_name AS company, ep.company_name AS employer_company
        FROM jobs j
        LEFT JOIN employer_profiles ep ON ep.id = j.employer_id
        WHERE j.id = ${id}
      `;
      if (!result.length) return NextResponse.json({ error: 'Job not found' }, { status: 404 });

      const skills = await sql`
        SELECT s.id, s.name, js.importance FROM job_skills js
        JOIN skills s ON s.id = js.skill_id
        WHERE js.job_id = ${id}
      `;
      return NextResponse.json({ job: { ...result[0], skills } });
    }

    // Fetch all active jobs with company names
    const rows = await sql`
      SELECT j.*, ep.company_name AS company, ep.company_name AS employer_company
      FROM jobs j
      LEFT JOIN employer_profiles ep ON ep.id = j.employer_id
      WHERE j.is_active = true
      ORDER BY j.created_at DESC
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
      jobs = jobs.filter(j => String(j.job_type ?? '') === jobType);
    }
    if (experienceLevel) {
      jobs = jobs.filter(j => String(j.experience_level ?? '') === experienceLevel);
    }
    if (salaryMin) {
      const min = parseInt(salaryMin, 10);
      jobs = jobs.filter(j => Number(j.salary_min ?? 0) >= min);
    }
    if (limit) {
      jobs = jobs.slice(0, limit);
    }

    const total = jobs.length;
    const totalPages = Math.ceil(total / pageSize);
    const paginated = jobs.slice((page - 1) * pageSize, page * pageSize);

    // Map to consistent shape — normalise snake_case DB columns to camelCase for frontend
    let mapped = paginated.map(j => ({
      id: j.id,
      title: j.title,
      companyName: j.company ?? j.employer_company ?? 'Company',
      company:     j.company ?? j.employer_company ?? 'Company',
      location:    j.location,
      jobType:     j.job_type,
      job_type:    j.job_type,
      experienceLevel:  j.experience_level,
      experience_level: j.experience_level,
      salaryMin:   j.salary_min,
      salaryMax:   j.salary_max,
      salary_min:  j.salary_min,
      salary_max:  j.salary_max,
      description: j.description,
      isActive:    j.is_active,
      is_active:   j.is_active,
      applicationDeadline: j.application_deadline,
      createdAt:   j.created_at,
      created_at:  j.created_at,
      employerId:  j.employer_id,
      jobEmbedding: j.job_embedding,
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

    // Find or auto-create employer profile (snake_case columns)
    let empRows = await sql`SELECT id FROM employer_profiles WHERE user_id = ${user.id} LIMIT 1`;
    if (!empRows.length) {
      const userRows = await sql`SELECT name FROM users WHERE id = ${user.id} LIMIT 1`;
      const companyName = String(userRows[0]?.name ?? 'My Company');
      try {
        await sql`
          INSERT INTO employer_profiles (user_id, company_name, created_at, updated_at)
          VALUES (${user.id}, ${companyName}, NOW(), NOW())
        `;
      } catch { /* race — ignore */ }
      empRows = await sql`SELECT id FROM employer_profiles WHERE user_id = ${user.id} LIMIT 1`;
      if (!empRows.length) {
        return NextResponse.json({ error: 'Could not create employer profile. Please save your profile first.' }, { status: 400 });
      }
    }

    const employerProfileId = empRows[0].id;
    const { title, description, location, salaryMin, salaryMax, jobType, experienceLevel, skills, companyName } = body;
    if (!title) return NextResponse.json({ error: 'Title is required' }, { status: 400 });

    if (companyName && String(companyName).trim()) {
      await sql`UPDATE employer_profiles SET company_name = ${String(companyName).trim()}, updated_at = NOW() WHERE id = ${employerProfileId}`.catch(() => {});
    }

    const jobId = newId('job');
    const [inserted] = await sql`
      INSERT INTO jobs (id, employer_id, title, description, location, salary_min, salary_max, job_type, experience_level, is_active, created_at, updated_at)
      VALUES (${jobId}, ${employerProfileId}, ${title}, ${description ?? ''}, ${location ?? ''}, ${salaryMin ?? null}, ${salaryMax ?? null}, ${jobType ?? 'full-time'}, ${experienceLevel ?? 'mid'}, true, NOW(), NOW())
      RETURNING id
    `;

    // Insert job skills — snake_case: job_id, skill_id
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
          INSERT INTO job_skills (id, job_id, skill_id, importance)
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
