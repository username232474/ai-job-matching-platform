export const runtime = 'nodejs';

import { neon } from '@neondatabase/serverless';
import { NextResponse } from 'next/server';
import { getCurrentUser } from '@backend/lib/auth/get-user';
import { newId } from '@backend/lib/db/ids';

const sql = neon(process.env.DATABASE_URL!);

export async function GET() {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const rows = await sql`
      SELECT * FROM saved_searches
      WHERE "userId" = ${user.id}
      ORDER BY "createdAt" DESC
    `;

    return NextResponse.json({
      savedSearches: rows.map((r) => ({
        id: String(r.id),
        userId: String(r.userId),
        name: String(r.name),
        query: String(r.query),
        filters: r.filters ? JSON.parse(String(r.filters)) : {},
        createdAt: String(r.createdAt),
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
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await request.json();
    const { name, query, filters } = body;

    if (!name) {
      return NextResponse.json({ error: 'Name is required' }, { status: 400 });
    }

    const id = newId('search');
    const filtersStr = filters ? JSON.stringify(filters) : null;

    const result = await sql`
      INSERT INTO saved_searches (id, "userId", name, query, filters, "createdAt")
      VALUES (${id}, ${user.id}, ${name}, ${query || ''}, ${filtersStr}, NOW())
      RETURNING *
    `;

    const r = result[0];
    return NextResponse.json({
      success: true,
      savedSearch: {
        id: String(r.id),
        userId: String(r.userId),
        name: String(r.name),
        query: String(r.query),
        filters: r.filters ? JSON.parse(String(r.filters)) : {},
        createdAt: String(r.createdAt),
      },
    });
  } catch (error) {
    console.error('Saved searches POST error:', error);
    return NextResponse.json({ error: 'Failed to save search' }, { status: 500 });
  }
}
