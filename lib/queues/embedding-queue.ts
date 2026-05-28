/**
 * Embedding job queue stub.
 *
 * Currently runs synchronously in-process.
 * Replace the body of `enqueueEmbeddingJob` with BullMQ when Redis is available:
 *
 *   import { Queue } from 'bullmq';
 *   const embeddingQueue = new Queue('embeddings', { connection: redisConnection });
 *   await embeddingQueue.add('embed', job);
 */

export interface EmbeddingJob {
  /** 'job' to embed a job posting, 'profile' to embed a user profile */
  type: 'job' | 'profile';
  /** jobId when type === 'job', userId when type === 'profile' */
  id: string;
}

/**
 * Enqueue an embedding generation job.
 * Currently runs synchronously; replace with BullMQ when Redis is configured.
 */
export async function enqueueEmbeddingJob(job: EmbeddingJob): Promise<void> {
  try {
    if (job.type === 'job') {
      const { refreshJobEmbedding } = await import('@/lib/jobs/service');
      await refreshJobEmbedding(job.id);
    } else {
      const { refreshUserProfileEmbedding } = await import('@/lib/jobs/service');
      await refreshUserProfileEmbedding(job.id);
    }
  } catch (err) {
    // Queue failures must never crash the caller
    console.warn(`enqueueEmbeddingJob failed for ${job.type}:${job.id}`, err);
  }
}
