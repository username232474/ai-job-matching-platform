/**
 * BACKEND — Embedding job queue.
 * Falls back to sync processing when Redis is not configured.
 */
import { Queue, Worker } from 'bullmq';
import { getRedisConnectionConfig } from './redis';

export interface EmbeddingJob {
  type: 'job' | 'profile';
  id: string;
}

const REDIS_URL = process.env.REDIS_URL;
let embeddingQueue: Queue | null = null;
let embeddingWorker: Worker | null = null;

if (REDIS_URL) {
  try {
    const connection = getRedisConnectionConfig();
    embeddingQueue = new Queue('embeddings', { connection });
    embeddingWorker = new Worker(
      'embeddings',
      async (job) => {
        const { type, id } = job.data as EmbeddingJob;
        if (type === 'job') {
          const { refreshJobEmbedding } = await import('@backend/lib/jobs/service');
          await refreshJobEmbedding(id);
        } else {
          const { refreshUserProfileEmbedding } = await import('@backend/lib/jobs/service');
          await refreshUserProfileEmbedding(id);
        }
      },
      { connection }
    );
    embeddingWorker.on('failed', (job, err) => {
      console.error(`Embedding job failed: ${job?.id}`, err);
    });
  } catch (err) {
    console.warn('BullMQ init failed, falling back to sync processing:', err);
    embeddingQueue = null;
    embeddingWorker = null;
  }
}

export async function enqueueEmbeddingJob(job: EmbeddingJob): Promise<void> {
  try {
    if (embeddingQueue) {
      await embeddingQueue.add('generate-embedding', job, {
        attempts: 3,
        backoff: { type: 'exponential', delay: 1000 },
      });
      return;
    }
    // Sync fallback
    if (job.type === 'job') {
      const { refreshJobEmbedding } = await import('@backend/lib/jobs/service');
      await refreshJobEmbedding(job.id);
    } else {
      const { refreshUserProfileEmbedding } = await import('@backend/lib/jobs/service');
      await refreshUserProfileEmbedding(job.id);
    }
  } catch (err) {
    console.error(`enqueueEmbeddingJob failed for ${job.type}:${job.id}`, err);
  }
}
