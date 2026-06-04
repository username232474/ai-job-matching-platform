import { Queue } from 'bullmq';
import { redisConnection } from './redis';

const embeddingQueue = new Queue('embedding', { connection: redisConnection });
const recommendationQueue = new Queue('recommendation', { connection: redisConnection });

export async function getQueueMetrics() {
  const [embedding, recommendation] = await Promise.all([
    embeddingQueue.getJobCounts(),
    recommendationQueue.getJobCounts(),
    embeddingQueue.getMetrics('completed'),
    recommendationQueue.getMetrics('completed'),
  ]);

  return {
    embedding: {
      waiting: embedding.waiting,
      active: embedding.active,
      completed: embedding.completed,
      failed: embedding.failed,
      delayed: embedding.delayed,
    },
    recommendation: {
      waiting: recommendation.waiting,
      active: recommendation.active,
      completed: recommendation.completed,
      failed: recommendation.failed,
      delayed: recommendation.delayed,
    },
  };
}