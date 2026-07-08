import { Worker, Job } from 'bullmq';
import { getRedisConnectionConfig } from '@backend/lib/queues/redis';
import { QUEUE_NAMES, type RecommendationJob } from '@backend/lib/queues';
import { recommendationEngine } from '@backend/lib/ai/recommendation-engine';
import { workerMonitor } from '@backend/lib/monitoring/worker-health';

/**
 * Processes recommendation update jobs.
 * Re-computes and caches the top-N recommendations for a user,
 * optionally triggered by a new job posting or profile update.
 */
export function createRecommendationWorker() {
  if (!process.env.REDIS_URL) {
    console.warn('[RecommendationWorker] Redis not configured, worker not started.');
    return null;
  }

  const workerId = `recommendation-worker-${process.pid}`;
  workerMonitor.registerWorker(workerId, 'recommendations');

  const worker = new Worker<RecommendationJob>(
    QUEUE_NAMES.RECOMMENDATION_UPDATE,
    async (job: Job<RecommendationJob>) => {
      const { userId, forceUpdate } = job.data;
      console.log(`[RecommendationWorker] Updating recommendations for user ${userId} (force=${forceUpdate})`);

      try {
        const results = await recommendationEngine.getRecommendationsForUser(userId, 20);
        console.log(`[RecommendationWorker] Generated ${results.length} recommendations for ${userId}`);
        return { success: true, userId, count: results.length };
      } catch (error) {
        console.error(`[RecommendationWorker] Failed for user ${userId}:`, error);
        throw error;
      }
    },
    { connection: getRedisConnectionConfig(), concurrency: 5 }
  );

  worker.on('completed', (job) => {
    console.log(`[RecommendationWorker] ✓ ${job.id}`);
    const processingTime = job.finishedOn && job.processedOn
      ? job.finishedOn - job.processedOn
      : 0;
    workerMonitor.recordJobProcessed(workerId, processingTime, true);
  });

  worker.on('failed', (job, err) => {
    console.error(`[RecommendationWorker] ✗ ${job?.id}`, err);
    workerMonitor.recordJobProcessed(workerId, 0, false);
    workerMonitor.updateWorkerStatus(workerId, 'failed');
  });

  worker.on('error', (err) => {
    console.error(`[RecommendationWorker] Worker error:`, err);
    workerMonitor.updateWorkerStatus(workerId, 'failed');
  });

  worker.on('closing', () => {
    workerMonitor.updateWorkerStatus(workerId, 'stopped');
  });

  return worker;
}
