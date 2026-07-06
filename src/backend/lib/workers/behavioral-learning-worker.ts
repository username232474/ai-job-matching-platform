import { Worker, Job } from 'bullmq';
import { getRedisConnectionConfig } from '@backend/lib/queues/redis';
import { QUEUE_NAMES, type BehavioralLearningJob } from '@backend/lib/queues';
import { behavioralLearning } from '@backend/lib/ai/behavioral-learning';

/**
 * Processes behavioral learning events asynchronously.
 * Persists click/save/apply/ignore/dismiss events to recommendation_events
 * so ranking adjustments can be applied on the next recommendation pass.
 */
export function createBehavioralLearningWorker() {
  if (!process.env.REDIS_URL) {
    console.warn('[BehavioralLearning] Redis not configured, worker not started.');
    return null;
  }

  const worker = new Worker<BehavioralLearningJob>(
    QUEUE_NAMES.BEHAVIORAL_LEARNING,
    async (job: Job<BehavioralLearningJob>) => {
      const { userId, eventType, jobId, matchScore } = job.data;

      try {
        await behavioralLearning.trackRecommendationEvent({
          userId,
          jobId,
          eventType,
          matchScore,
        });

        console.log(`[BehavioralLearning] Tracked ${eventType} event for user ${userId} / job ${jobId}`);
        return { success: true };
      } catch (error) {
        console.error('[BehavioralLearning] Failed to track event:', error);
        throw error;
      }
    },
    { connection: getRedisConnectionConfig(), concurrency: 10 }
  );

  worker.on('completed', job => console.log(`[BehavioralLearning] ✓ ${job.id}`));
  worker.on('failed', (job, err) => console.error(`[BehavioralLearning] ✗ ${job?.id}`, err));

  return worker;
}
