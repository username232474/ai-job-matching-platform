export const runtime = 'nodejs';

import { neon } from '@neondatabase/serverless';
import { NextResponse } from 'next/server';

const sql = neon(process.env.DATABASE_URL!);

/**
 * GET /api/search/autocomplete?q=<query>
 *
 * Returns up to 10 deduplicated suggestions combining:
 *  - job titles (max 8)
 *  - skill names (max 5)
 */
export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const q = (searchParams.get('q') ?? '').trim();

    if (!q || q.length < 1) {
      return NextResponse.json({ suggestions: [] });
    }

    const pattern = `${q}%`;

    const [titleRows, skillRows] = await Promise.all([
      sql`
        SELECT DISTINCT title
        FROM jobs
        WHERE "isActive" = true
          AND title ILIKE ${pattern}
        ORDER BY title
        LIMIT 8
      `,
      sql`
        SELECT DISTINCT name
        FROM skills
        WHERE name ILIKE ${pattern}
        ORDER BY name
        LIMIT 5
      `,
    ]);

    const titles = titleRows.map((r) => String(r.title));
    const skillNames = skillRows.map((r) => String(r.name));

    // Merge, deduplicate (case-insensitive), cap at 10
    const seen = new Set<string>();
    const suggestions: string[] = [];

    for (const s of [...titles, ...skillNames]) {
      const key = s.toLowerCase();
      if (!seen.has(key)) {
        seen.add(key);
        suggestions.push(s);
        if (suggestions.length >= 10) break;
      }
    }

    return NextResponse.json({ suggestions });
  } catch (error) {
    console.error('Autocomplete error:', error);
    return NextResponse.json({ suggestions: [] }, { status: 500 });
  }
}
