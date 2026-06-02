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
  try {
    return jwt.verify(token, SECRET) as any;
  } catch {
    return null;
  }
}

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');
    const search = searchParams.get('search');
    const location = searchParams.get('location');
    const jobType = searchParams.get('jobType');
    const limit = searchParams.get('limit');
    const useSemantic = searchParams.get('semantic') === 'true';

    // If id parameter is provided, return single job
    if (id) {
      const result = await sql`
        SELECT j.*, u.name as company
        FROM jobs j
        LEFT JOIN users u ON j."employerId" = u.id
        WHERE j.id = ${id}
      `;

      if (result.length === 0) {
        return NextResponse.json({ error: 'Job not found' }, { status: 404 });
      }
      return NextResponse.json({ job: result[0] });
    }

    // Use semantic search if requested and search term is provided
    if (useSemantic && search) {
      try {
        const { semanticSearch } = await import('@/lib/search/semantic-search');
        const results = await semanticSearch.hybridSearch(search, {
          location: location || undefined,
          jobType: jobType || undefined,
        }, parseInt(limit || '20'));
        return NextResponse.json({ jobs: results.map(r => ({ ...r.job, similarity: r.similarity })) });
      } catch (semanticError) {
        console.warn('Semantic search failed, falling back to keyword search:', semanticError);
        // Fall through to keyword search
      }
    }

    // Build query with filters (keyword search)
    let query = `
      SELECT j.*, u.name as company
      FROM jobs j
      LEFT JOIN users u ON j."employerId" = u.id
      WHERE j."isActive" = true
    `;
    const params: any[] = [];

    if (search) {
      query += ` AND (j.title ILIKE ${`%${search}%`} OR j.description ILIKE ${`%${search}%`})`;
    }

    if (location) {
      query += ` AND j.location ILIKE ${`%${location}%`}`;
    }

    if (jobType) {
      query += ` AND j."jobType" = ${jobType}`;
    }

    query += ` ORDER BY j."createdAt" DESC`;

    if (limit) {
      query += ` LIMIT ${limit}`;
    }

    const jobs = await sql.query(query);
    return NextResponse.json({ jobs });
  } catch (error) {
    console.error('Error:', error);
    return NextResponse.json({ error: 'Failed to fetch jobs' }, { status: 500 });
  }
}

export async function POST(request: Request) {
  // Apply rate limiting for API endpoint
  const protection = await protectAPI(request as any, { rateLimitType: 'api', requireAuth: true });
  if (!protection.authorized) {
    return protection.response;
  }

  try {
    const user = await getUser();
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized - Please login' }, { status: 401 });
    }
    if (user.role !== 'employer') {
      return NextResponse.json({ error: 'Unauthorized - Employers only' }, { status: 403 });
    }
    
    const body = await request.json();
    const { title, description, location, salaryMin, salaryMax, jobType, experienceLevel } = body;
    
    const result = await sql`
      INSERT INTO jobs ("employerId", title, description, location, "salaryMin", "salaryMax", "jobType", "experienceLevel", "isActive")
      VALUES (${user.id}, ${title}, ${description}, ${location}, ${salaryMin}, ${salaryMax}, ${jobType}, ${experienceLevel}, true)
      RETURNING id
    `;
    
    return NextResponse.json({ success: true, jobId: result[0].id });
  } catch (error) {
    console.error('Error creating job:', error);
    return NextResponse.json({ error: 'Failed to create job' }, { status: 500 });
  }
}
