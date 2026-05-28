export const runtime = 'nodejs';

import { neon } from '@neondatabase/serverless';
import { NextResponse } from 'next/server';

const sql = neon(process.env.DATABASE_URL!);

/**
 * GET /api/jobs/autocomplete?q=<query>
 * Returns up to 8 job title suggestions matching the query.
 */
export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const q = (searchParams.get('q') ?? '').trim();

    if (!q || q.length < 2) {
      return NextResponse.json({ suggestions: [] });
    }

    const pattern = `%${q}%`;

    const rows = await sql`
      SELECT DISTINCT title
      FROM jobs
      WHERE "isActive" = true
        AND title ILIKE ${pattern}
      ORDER BY title
      LIMIT 8
    `;

    const suggestions = rows.map((r) => String(r.title));
    return NextResponse.json({ suggestions });
  } catch (error) {
    console.error('Autocomplete error:', error);
    return NextResponse.json({ suggestions: [] }, { status: 500 });
  }
}
