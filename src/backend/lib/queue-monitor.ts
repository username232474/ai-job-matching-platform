// Queue monitor — returns safe mock metrics when Redis is not configured.
// When Redis IS configured (REDIS_URL set), it returns real BullMQ queue stats.

export interface QueueMetrics {
  embedding: { waiting: number; active: number; completed: number; failed: number; delayed: number };
  recommendation: { waiting: number; active: number; completed: number; failed: number; delayed: number };
}

const emptyQueue = { waiting: 0, active: 0, completed: 0, failed: 0, delayed: 0 };

export async function getQueueMetrics(): Promise<QueueMetrics> {
  if (!process.env.REDIS_URL && !process.env.UPSTASH_REDIS_REST_URL) {
    // Redis not configured — return empty metrics (not an error)
    return { embedding: emptyQueue, recommendation: emptyQueue };
  }

  try {
    const { Queue } = await import('bullmq');
    const { getRedisConnectionConfig } = await import('./queues/redis');
    const conn = getRedisConnectionConfig();

    const [embeddingQ, recommendationQ] = [
      new Queue('embedding', { connection: conn }),
      new Queue('recommendation', { connection: conn }),
    ];

    const [embedding, recommendation] = await Promise.all([
      embeddingQ.getJobCounts(),
      recommendationQ.getJobCounts(),
    ]);

    await embeddingQ.close();
    await recommendationQ.close();

    return {
      embedding: {
        waiting: embedding.waiting ?? 0,
        active: embedding.active ?? 0,
        completed: embedding.completed ?? 0,
        failed: embedding.failed ?? 0,
        delayed: embedding.delayed ?? 0,
      },
      recommendation: {
        waiting: recommendation.waiting ?? 0,
        active: recommendation.active ?? 0,
        completed: recommendation.completed ?? 0,
        failed: recommendation.failed ?? 0,
        delayed: recommendation.delayed ?? 0,
      },
    };
  } catch (err) {
    console.warn('[QueueMonitor] Could not connect to Redis:', err);
    return { embedding: emptyQueue, recommendation: emptyQueue };
  }
}
