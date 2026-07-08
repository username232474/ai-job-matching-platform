export const runtime = 'nodejs';

import { sql } from '@backend/lib/db/client';
import { NextResponse } from 'next/server';
import { getCurrentUser } from '@backend/lib/auth/get-user';

export async function GET() {
  try {
    const user = await getCurrentUser();
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const rows = await sql`
      SELECT id, "userId", name, query, filters, "createdAt"
      FROM saved_searches
      WHERE "userId" = ${user.id}
      ORDER BY "createdAt" DESC
    `;

    return NextResponse.json({
      savedSearches: rows.map(r => ({
        id: String(r.id),
        userId: String(r['userId']),
        name: String(r.name),
        query: String(r.query ?? ''),
        filters: r.filters
          ? (typeof r.filters === 'string' ? JSON.parse(r.filters) : r.filters)
          : {},
        createdAt: String(r['createdAt']),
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
      INSERT INTO saved_searches ("userId", name, query, filters, "createdAt")
      VALUES (
        ${user.id}, ${name}, ${query || ''},
        ${filters ? JSON.stringify(filters) : null}, NOW()
      )
      RETURNING id, "userId", name, query, filters, "createdAt"
    `;

    return NextResponse.json({
      success: true,
      savedSearch: {
        id: String(r.id),
        userId: String(r['userId']),
        name: String(r.name),
        query: String(r.query ?? ''),
        filters: r.filters
          ? (typeof r.filters === 'string' ? JSON.parse(r.filters) : r.filters)
          : {},
        createdAt: String(r['createdAt']),
      },
    }, { status: 201 });
  } catch (error) {
    console.error('Saved searches POST error:', error);
    return NextResponse.json({ error: 'Failed to save search' }, { status: 500 });
  }
}
