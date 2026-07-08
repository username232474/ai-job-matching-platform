export const runtime = 'nodejs';

import { NextResponse } from 'next/server';
import { getCurrentUser, requireRole } from '@backend/lib/auth/get-user';
import { sql } from '@backend/lib/db/client';

/**
 * GET /api/search/analytics
 * Admin-only endpoint returning recent search events.
 */
export async function GET(request: Request) {
  try {
    const user = requireRole(await getCurrentUser(), ['admin']);
    if (!user) {
      return NextResponse.json({ error: 'Admin access required' }, { status: 403 });
    }

    const { searchParams } = new URL(request.url);
    const page = Math.max(1, Number(searchParams.get('page') ?? '1') || 1);
    const limit = Math.min(100, Math.max(1, Number(searchParams.get('limit') ?? '50') || 50));
    const offset = (page - 1) * limit;

    const [events, countResult] = await Promise.all([
      sql`SELECT * FROM search_events ORDER BY "createdAt" DESC LIMIT ${limit} OFFSET ${offset}`,
      sql`SELECT COUNT(*)::int AS total FROM search_events`,
    ]);

    const total = (countResult[0] as { total: number })?.total ?? 0;
    return NextResponse.json({
      events,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    });
  } catch (error) {
    console.error('Search analytics error:', error);
    return NextResponse.json({ error: 'Failed to fetch analytics' }, { status: 500 });
  }
}
