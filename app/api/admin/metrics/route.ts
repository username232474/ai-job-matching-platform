import { NextRequest, NextResponse } from 'next/server';
import { requireRole } from '@/lib/auth/get-user';
import { withAPIProtection } from '@/lib/middleware/api-protection';
import { logger } from '@/lib/logger';
import { getQueueMetrics } from '@/lib/queue-monitor';

async function getMetrics() {
  // Mock metrics - replace with actual OpenTelemetry data
  return {
    api: {
      latency: {
        p50: 45,
        p95: 120,
        p99: 250,
      },
      requestsPerMinute: 1250,
      errorRate: 0.02,
    },
    ai: {
      embeddingLatency: 85,
      recommendationLatency: 95,
      queueDepth: 12,
    },
    database: {
      connectionPool: 15,
      activeQueries: 3,
      slowQueriesLastHour: 8,
    },
    queue: await getQueueMetrics(),
  };
}

async function handler(req: NextRequest) {
  try {
    const metrics = await getMetrics();
    
    logger.info({
      type: 'metrics_collected',
      metrics: Object.keys(metrics),
    });
    
    return NextResponse.json(metrics);
  } catch (error) {
    logger.error({ type: 'metrics_error', error: String(error) });
    return NextResponse.json({ error: 'Failed to fetch metrics' }, { status: 500 });
  }
}

export const GET = withAPIProtection(requireRole(['ADMIN'])(handler));