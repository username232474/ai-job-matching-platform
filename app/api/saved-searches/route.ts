export const runtime = 'nodejs';

import { neon } from '@neondatabase/serverless';
import { NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth/get-user';

const sql = neon(process.env.DATABASE_URL!);

export async function GET() {
  try {
    const user = await getCurrentUser();
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const rows = await sql`
      SELECT id, user_id, name, query, filters, created_at
      FROM saved_searches
      WHERE user_id = ${user.id}
      ORDER BY created_at DESC
    `;

    return NextResponse.json({
      savedSearches: rows.map((r) => ({
        id: String(r.id),
        userId: String(r.user_id),
        name: String(r.name),
        query: String(r.query ?? ''),
        filters: r.filters ? (typeof r.filters === 'string' ? JSON.parse(r.filters) : r.filters) : {},
        createdAt: String(r.created_at),
      })),
    });
  } catch (error) {
    console.error('Saved searches GET error:', error);
    return NextResponse.json({ error: 'Failed to fetch saved searches' }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const user = await getCurrentUser();
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const { name, query, filters } = await request.json();
    if (!name) return NextResponse.json({ error: 'Name is required' }, { status: 400 });

    const [r] = await sql`
      INSERT INTO saved_searches (user_id, name, query, filters, created_at)
      VALUES (${user.id}, ${name}, ${query || ''}, ${filters ? JSON.stringify(filters) : null}, NOW())
      RETURNING id, user_id, name, query, filters, created_at
    `;

    return NextResponse.json({
      success: true,
      savedSearch: {
        id: String(r.id),
        userId: String(r.user_id),
        name: String(r.name),
        query: String(r.query ?? ''),
        filters: r.filters ? (typeof r.filters === 'string' ? JSON.parse(r.filters) : r.filters) : {},
        createdAt: String(r.created_at),
      },
    }, { status: 201 });
  } catch (error) {
    console.error('Saved searches POST error:', error);
    return NextResponse.json({ error: 'Failed to save search' }, { status: 500 });
  }
}
