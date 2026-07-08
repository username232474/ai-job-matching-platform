export const runtime = 'nodejs';

import { NextRequest, NextResponse } from 'next/server';
import { getCurrentUser } from '@backend/lib/auth/get-user';
import { sql } from '@backend/lib/db/client';
import { logger } from '@backend/lib/logger';

/**
 * GET /api/admin/email-failures
 * Returns paginated email delivery failures from the last 24 hours.
 * Requires admin role.
 */
export async function GET(req: NextRequest): Promise<NextResponse> {
  try {
    const user = await getCurrentUser();
    if (!user || user.role !== 'admin') {
      return NextResponse.json({ error: 'Admin access required' }, { status: 403 });
    }

    const { searchParams } = new URL(req.url);
    const page = Math.max(1, parseInt(searchParams.get('page') || '1', 10));
    const limit = Math.min(100, Math.max(1, parseInt(searchParams.get('limit') || '50', 10)));
    const offset = (page - 1) * limit;
    const last24h = new Date(Date.now() - 24 * 60 * 60 * 1000);

    const [failures, countResult] = await Promise.all([
      sql`
        SELECT id, recipient, subject, error_message AS "errorMessage", timestamp
        FROM email_failures
        WHERE timestamp > ${last24h.toISOString()}
        ORDER BY timestamp DESC
        LIMIT ${limit} OFFSET ${offset}
      `,
      sql`
        SELECT COUNT(*)::int AS count
        FROM email_failures
        WHERE timestamp > ${last24h.toISOString()}
      `,
    ]);

    const count = (countResult[0] as { count: number })?.count ?? 0;

    logger.info({ type: 'admin_email_failures_fetched', count, page });

    return NextResponse.json({ failures, count, page, limit });
  } catch (error) {
    logger.error({ type: 'admin_email_failures_error', error: String(error) });
    return NextResponse.json({ error: 'Failed to fetch email failures' }, { status: 500 });
  }
}
