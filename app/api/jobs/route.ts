import { neon } from '@neondatabase/serverless';
import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import jwt from 'jsonwebtoken';
import { protectAPI } from '@backend/lib/middleware/api-protection';
import { newId } from '@backend/lib/db/ids';

const sql = neon(process.env.DATABASE_URL!);
const SECRET = process.env.JWT_SECRET || 'secret';

async function getUser() {
  const token = (await cookies()).get('auth_token')?.value;
  if (!token) return null;
  try {
    return jwt.verify(token, SECRET) as { id: string; role: string };
  } catch {
    return null;
  }
}

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');
    const search = (searchParams.get('search') ?? '').trim();
    const location = (searchParams.get('location') ?? '').trim();
    const jobType = (searchParams.get('jobType') ?? '').trim();
    const limitParam = searchParams.get('limit');
    const limit = limitParam ? Math.min(100, Math.max(1, parseInt(limitParam, 10) || 20)) : null;
    const useSemantic = searchParams.get('semantic') === 'true';

    if (id) {
      const result = await sql`
        SELECT j.*, ep."companyName" as company, ep."companyName" as employer_company
        FROM jobs j
        LEFT JOIN employer_profiles ep ON ep.id = j."employerId"
        WHERE j.id = ${id}
      `;
      if (result.length === 0) {
        return NextResponse.json({ error: 'Job not found' }, { status: 404 });
      }
      return NextResponse.json({ job: result[0] });
    }

    if (useSemantic && search) {
      try {
        const { semanticSearch } = await import('@/src/backend/lib/search/semantic-search');
        const results = await semanticSearch.hybridSearch(
          search,
          { location: location || undefined, jobType: jobType || undefined },
          limit ?? 20
        );
        return NextResponse.json({
          jobs: results.map((r) => ({ ...r.job, similarity: r.similarity, company: r.job.company })),
        });
      } catch (semanticError) {
        console.warn('Semantic search failed, falling back to keyword search:', semanticError);
      }
    }

    // Safe tagged-template query (no sql.query string building)
    const rows = await sql`
      SELECT j.*, ep."companyName" as company, ep."companyName" as employer_company
      FROM jobs j
      LEFT JOIN employer_profiles ep ON ep.id = j."employerId"
      WHERE j."isActive" = true
      ORDER BY j."createdAt" DESC
    `;

    let jobs = rows as Record<string, unknown>[];

    if (search) {
      const q = search.toLowerCase();
      jobs = jobs.filter(
        (j) =>
          String(j.title ?? '').toLowerCase().includes(q) ||
          String(j.description ?? '').toLowerCase().includes(q)
      );
    }
    if (location) {
      const loc = location.toLowerCase();
      jobs = jobs.filter((j) => String(j.location ?? '').toLowerCase().includes(loc));
    }
    if (jobType) {
      jobs = jobs.filter((j) => String(j.jobType ?? j.job_type ?? '') === jobType);
    }
    if (limit) {
      jobs = jobs.slice(0, limit);
    }

    // Pagination
    const page = Math.max(1, parseInt(searchParams.get('page') ?? '1', 10));
    const pageSize = Math.min(50, Math.max(1, parseInt(searchParams.get('pageSize') ?? '9', 10)));
    const total = jobs.length;
    const totalPages = Math.ceil(total / pageSize);
    const paginated = jobs.slice((page - 1) * pageSize, page * pageSize);

    return NextResponse.json({ jobs: paginated, total, page, pageSize, totalPages });
  } catch (error) {
    console.error('GET /api/jobs error:', error);
    return NextResponse.json({ error: 'Failed to fetch jobs' }, { status: 500 });
  }
}

export async function POST(request: Request) {
  const protection = await protectAPI(request as never, { rateLimitType: 'api', requireAuth: true });
  if (!protection.authorized) {
    return protection.response!;
  }

  try {
    const user = await getUser();
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized - Please login' }, { status: 401 });
    }
    if (user.role !== 'employer') {
      return NextResponse.json({ error: 'Unauthorized - Employers only' }, { status: 403 });
    }

    const emp = await sql`
      SELECT id FROM employer_profiles WHERE "userId" = ${user.id} LIMIT 1
    `;
    if (!emp.length) {
      return NextResponse.json({ error: 'Employer profile required' }, { status: 400 });
    }

    const body = await request.json();
    const { title, description, location, salaryMin, salaryMax, jobType, experienceLevel } = body;

    const result = await sql`
      INSERT INTO jobs (
        id, "employerId", title, description, location,
        "salaryMin", "salaryMax", "jobType", "experienceLevel", "isActive", "createdAt", "updatedAt"
      )
      VALUES (
        ${newId('job')},
        ${emp[0].id}, ${title}, ${description}, ${location},
        ${salaryMin}, ${salaryMax}, ${jobType}, ${experienceLevel}, true, NOW(), NOW()
      )
      RETURNING id
    `;

    return NextResponse.json({ success: true, jobId: result[0].id });
  } catch (error) {
    console.error('Error creating job:', error);
    return NextResponse.json({ error: 'Failed to create job' }, { status: 500 });
  }
}
