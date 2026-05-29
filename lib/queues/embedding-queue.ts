/**
 * SaaS-Ready Embedding Job Queue with BullMQ & Redis.
 *
 * Configures Redis queueing if REDIS_URL is provided,
 * otherwise falls back gracefully to in-process async processing.
 */

import { Queue, Worker } from 'bullmq';
import IORedis from 'ioredis';

export interface EmbeddingJob {
  /** 'job' to embed a job posting, 'profile' to embed a user profile */
  type: 'job' | 'profile';
  /** jobId when type === 'job', userId when type === 'profile' */
  id: string;
}

const REDIS_URL = process.env.REDIS_URL;
let embeddingQueue: Queue | null = null;
let embeddingWorker: Worker | null = null;
let redisConnection: IORedis | null = null;

// Initialize BullMQ if Redis is active
if (REDIS_URL) {
  try {
    redisConnection = new IORedis(REDIS_URL, {
      maxRetriesPerRequest: null,
    });
    
    embeddingQueue = new Queue('embeddings', {
      connection: redisConnection,
    });

    console.log('BullMQ: Successfully connected to Redis queue.');

    // Initialize worker in background process
    embeddingWorker = new Worker(
      'embeddings',
      async (job) => {
        const { type, id } = job.data as EmbeddingJob;
        console.log(`BullMQ: Processing background embedding job for ${type}:${id}...`);
        
        if (type === 'job') {
          const { refreshJobEmbedding } = await import('@/lib/jobs/service');
          await refreshJobEmbedding(id);
        } else {
          const { refreshUserProfileEmbedding } = await import('@/lib/jobs/service');
          await refreshUserProfileEmbedding(id);
        }
        console.log(`BullMQ: Successfully generated embedding for ${type}:${id}`);
      },
      { connection: redisConnection }
    );

    embeddingWorker.on('failed', (job, err) => {
      console.error(`BullMQ Job failed: ${job?.id}`, err);
    });

  } catch (err) {
    console.warn('BullMQ initialization failed. Falling back to sync processing:', err);
    embeddingQueue = null;
    embeddingWorker = null;
  }
}

/**
 * Enqueue an embedding generation job.
 * Dispatches to BullMQ asynchronously if Redis is configured,
 * otherwise executes synchronously in-process as a fallback.
 */
export async function enqueueEmbeddingJob(job: EmbeddingJob): Promise<void> {
  try {
    if (embeddingQueue) {
      console.log(`BullMQ: Enqueuing background job for ${job.type}:${job.id}`);
      await embeddingQueue.add('generate-embedding', job, {
        attempts: 3,
        backoff: {
          type: 'exponential',
          delay: 1000,
        },
      });
      return;
    }

    // Graceful fallback to sync in-process execution
    console.log(`Queue: Redis not configured. Running sync in-process for ${job.type}:${job.id}...`);
    if (job.type === 'job') {
      const { refreshJobEmbedding } = await import('@/lib/jobs/service');
      await refreshJobEmbedding(job.id);
    } else {
      const { refreshUserProfileEmbedding } = await import('@/lib/jobs/service');
      await refreshUserProfileEmbedding(job.id);
    }
    console.log(`Queue: Sync job execution completed for ${job.type}:${job.id}`);
  } catch (err) {
    // Queue/Sync failures must never crash the API call
    console.error(`enqueueEmbeddingJob failed for ${job.type}:${job.id}`, err);
  }
}
