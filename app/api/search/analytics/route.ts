export const runtime = 'nodejs';

import { NextResponse } from 'next/server';
import { getCurrentUser, requireRole } from '@backend/lib/auth/get-user';
import { getRecentSearchEvents } from '@backend/lib/search/analytics';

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
    const limit = Math.min(200, Math.max(1, Number(searchParams.get('limit') ?? '50') || 50));

    const events = await getRecentSearchEvents(limit);
    return NextResponse.json({ events, total: events.length });
  } catch (error) {
    console.error('Search analytics error:', error);
    return NextResponse.json({ error: 'Failed to fetch analytics' }, { status: 500 });
  }
}
