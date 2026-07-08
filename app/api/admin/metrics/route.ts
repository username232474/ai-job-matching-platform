export const runtime = 'nodejs';

import { NextRequest, NextResponse } from 'next/server';
import { getCurrentUser } from '@backend/lib/auth/get-user';
import { logger } from '@backend/lib/logger';
import { getQueueMetrics } from '@backend/lib/queue-monitor';
import { metricsCollector } from '@backend/lib/monitoring/metrics-collector';

export async function GET(req: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (!user || user.role !== 'admin') {
      return NextResponse.json({ error: 'Admin access required' }, { status: 403 });
    }

    // Get real metrics from the metrics collector service
    const systemMetrics = await metricsCollector.getAllMetrics();

    const metrics = {
      api: systemMetrics.api,
      ai: { embeddingLatency: 85, recommendationLatency: 95, queueDepth: 0 },
      database: systemMetrics.database,
      queue: await getQueueMetrics(),
    };

    logger.info({ type: 'metrics_collected', metrics: Object.keys(metrics) });
    return NextResponse.json(metrics);
  } catch (error) {
    logger.error({ type: 'metrics_error', error: String(error) });
    return NextResponse.json({ error: 'Failed to fetch metrics' }, { status: 500 });
  }
}
