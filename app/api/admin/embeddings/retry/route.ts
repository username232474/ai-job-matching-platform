export const runtime = 'nodejs';

import { NextRequest, NextResponse } from 'next/server';
import { getCurrentUser } from '@backend/lib/auth/get-user';
import { sql } from '@backend/lib/db/client';
import { logger } from '@backend/lib/logger';
import { enqueueEmbeddingJob } from '@backend/lib/queues/embedding-queue';
import { z } from 'zod';

const retrySchema = z.object({
  entityId: z.string().min(1, 'entityId is required'),
  entityType: z.enum(['profile', 'job']),
});

/**
 * POST /api/admin/embeddings/retry
 *
 * Re-queues an embedding job for a previously failed entity and removes the
 * record from the failed_embeddings table on success.
 * Requires admin role.
 *
 * Request body: { entityId: string, entityType: "profile" | "job" }
 * Response: { success: true, entityId: string, entityType: string }
 */
export async function POST(req: NextRequest): Promise<NextResponse> {
  try {
    const user = await getCurrentUser();
    if (!user || user.role !== 'admin') {
      return NextResponse.json({ error: 'Admin access required' }, { status: 403 });
    }

    let body: unknown;
    try {
      body = await req.json();
    } catch {
      return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 });
    }

    const parsed = retrySchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? 'Invalid request body' },
        { status: 400 }
      );
    }

    const { entityId, entityType } = parsed.data;

    // Verify the record exists in failed_embeddings
    const existing = await sql`
      SELECT id FROM failed_embeddings
      WHERE entity_type = ${entityType} AND entity_id = ${entityId}
      LIMIT 1
    `;

    if (existing.length === 0) {
      return NextResponse.json(
        { error: 'No failed embedding record found for the given entityId and entityType' },
        { status: 404 }
      );
    }

    // Re-queue the embedding job
    await enqueueEmbeddingJob({ type: entityType, id: entityId });

    // Remove from failed_embeddings on successful re-queue
    await sql`
      DELETE FROM failed_embeddings
      WHERE entity_type = ${entityType} AND entity_id = ${entityId}
    `;

    logger.info({
      type: 'admin_embedding_retry_queued',
      entityId,
      entityType,
      adminUserId: user.id,
    });

    return NextResponse.json({ success: true, entityId, entityType });
  } catch (error) {
    logger.error({ type: 'admin_embedding_retry_error', error: String(error) });
    return NextResponse.json({ error: 'Failed to retry embedding job' }, { status: 500 });
  }
}
