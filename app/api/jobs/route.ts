export const runtime = 'nodejs';

import { neon } from '@neondatabase/serverless';
import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import jwt from 'jsonwebtoken';
import { protectAPI } from '@/lib/middleware/api-protection';

const sql = neon(process.env.DATABASE_URL!);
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

    // Single job by ID
    if (id) {
      const result = await sql`
        SELECT j.*, ep.company_name as company, ep.company_name as employer_company
        FROM jobs j
        LEFT JOIN employer_profiles ep ON ep.id = j.employer_id
        WHERE j.id = ${id}
      `;
      if (!result.length) return NextResponse.json({ error: 'Job not found' }, { status: 404 });

      // Get job skills
      const skills = await sql`
        SELECT s.id, s.name, js.importance FROM job_skills js
        JOIN skills s ON s.id = js.skill_id
        WHERE js.job_id = ${id}
      `;
      return NextResponse.json({ job: { ...result[0], skills } });
    }

    // Fetch all active jobs with company names
    let rows = await sql`
      SELECT j.*, ep.company_name as company, ep.company_name as employer_company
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

    // Map to consistent shape for frontend
    const mapped = paginated.map(j => ({
      id: j.id,
      title: j.title,
      companyName: j.company ?? j.employer_company ?? 'Company',
      company: j.company ?? j.employer_company ?? 'Company',
      location: j.location,
      jobType: j.job_type,
      job_type: j.job_type,
      experienceLevel: j.experience_level,
      experience_level: j.experience_level,
      salaryMin: j.salary_min,
      salaryMax: j.salary_max,
      salary_min: j.salary_min,
      salary_max: j.salary_max,
      description: j.description,
      isActive: j.is_active,
      is_active: j.is_active,
      applicationDeadline: j.application_deadline,
      createdAt: j.created_at,
      created_at: j.created_at,
      employerId: j.employer_id,
    }));

    return NextResponse.json({ jobs: mapped, total, page, pageSize, totalPages });
  } catch (error) {
    console.error('GET /api/jobs error:', error);
    return NextResponse.json({ error: 'Failed to fetch jobs' }, { status: 500 });
  }
}

export async function POST(request: Request) {
  const protection = await protectAPI(request as never, { rateLimitType: 'api', requireAuth: true });
  if (!protection.authorized) return protection.response!;

  try {
    const user = await getUser();
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    if (user.role !== 'employer') return NextResponse.json({ error: 'Employers only' }, { status: 403 });

    const emp = await sql`SELECT id FROM employer_profiles WHERE user_id = ${user.id} LIMIT 1`;
    if (!emp.length) return NextResponse.json({ error: 'Employer profile required' }, { status: 400 });

    const { title, description, location, salaryMin, salaryMax, jobType, experienceLevel, skills } = await request.json();
    if (!title) return NextResponse.json({ error: 'Title is required' }, { status: 400 });

    const [inserted] = await sql`
      INSERT INTO jobs (employer_id, title, description, location, salary_min, salary_max, job_type, experience_level, is_active, created_at, updated_at)
      VALUES (${emp[0].id}, ${title}, ${description ?? ''}, ${location ?? ''}, ${salaryMin ?? null}, ${salaryMax ?? null}, ${jobType ?? 'full-time'}, ${experienceLevel ?? 'mid'}, true, NOW(), NOW())
      RETURNING id
    `;

    // Insert job skills if provided
    if (Array.isArray(skills)) {
      for (const sk of skills) {
        if (!sk?.name?.trim()) continue;
        let [skill] = await sql`SELECT id FROM skills WHERE name ILIKE ${sk.name.trim()} LIMIT 1`;
        if (!skill) {
          [skill] = await sql`INSERT INTO skills (name) VALUES (${sk.name.trim()}) RETURNING id`;
        }
        await sql`
          INSERT INTO job_skills (job_id, skill_id, importance)
          VALUES (${inserted.id}, ${skill.id}, ${sk.importance || 'must-have'})
          ON CONFLICT DO NOTHING
        `.catch(() => {});
      }
    }

    return NextResponse.json({ success: true, jobId: inserted.id }, { status: 201 });
  } catch (error) {
    console.error('POST /api/jobs error:', error);
    return NextResponse.json({ error: 'Failed to create job' }, { status: 500 });
  }
}
