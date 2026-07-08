export const runtime = 'nodejs';

import { NextRequest, NextResponse } from 'next/server';
import { getCurrentUser } from '@backend/lib/auth/get-user';
import { sql } from '@backend/lib/db/client';
import { logger } from '@backend/lib/logger';

/**
 * GET /api/admin/embeddings/failed
 *
 * Returns a paginated list of failed embedding jobs from the failed_embeddings table.
 * Requires admin role.
 *
 * Query params:
 *   page  – 1-based page number (default: 1)
 *   limit – records per page (default: 20, max: 100)
 *
 * Response: { failedEmbeddings: [...], total: number, page: number, limit: number }
 */
export async function GET(req: NextRequest): Promise<NextResponse> {
  try {
    const user = await getCurrentUser();
    if (!user || user.role !== 'admin') {
      return NextResponse.json({ error: 'Admin access required' }, { status: 403 });
    }

    const { searchParams } = new URL(req.url);
    const page = Math.max(1, parseInt(searchParams.get('page') || '1', 10));
    const limit = Math.min(100, Math.max(1, parseInt(searchParams.get('limit') || '20', 10)));
    const offset = (page - 1) * limit;

    const [failedEmbeddings, countResult] = await Promise.all([
      sql`
        SELECT
          id,
          entity_type AS "entityType",
          entity_id   AS "entityId",
          error_message AS "errorMessage",
          retry_count AS "retryCount",
          created_at  AS "createdAt",
          last_retry_at AS "lastRetryAt"
        FROM failed_embeddings
        ORDER BY created_at DESC
        LIMIT ${limit} OFFSET ${offset}
      `,
      sql`SELECT COUNT(*)::int AS total FROM failed_embeddings`,
    ]);

    const total = (countResult[0] as { total: number }).total;

    logger.info({ type: 'admin_failed_embeddings_fetched', page, limit, total });

    return NextResponse.json({
      failedEmbeddings,
      total,
      page,
      limit,
    });
  } catch (error) {
    logger.error({ type: 'admin_failed_embeddings_error', error: String(error) });
    return NextResponse.json({ error: 'Failed to fetch failed embeddings' }, { status: 500 });
  }
}
