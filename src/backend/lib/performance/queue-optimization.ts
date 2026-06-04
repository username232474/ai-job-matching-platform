import { Queue, Worker, QueueOptions } from 'bullmq';

// Use plain connection config — BullMQ manages its own ioredis instance
const REDIS_URL = process.env.REDIS_URL || 'redis://localhost:6379';
const redisUrl = new URL(REDIS_URL);
const connection = {
  host: redisUrl.hostname,
  port: Number(redisUrl.port) || 6379,
  password: redisUrl.password || undefined,
  tls: REDIS_URL.startsWith('rediss://') ? {} : undefined,
};

export interface OptimizedQueueOptions extends Omit<QueueOptions, 'connection'> {
  connection?: QueueOptions['connection'];
  concurrency?: number;
  batchSize?: number;
  batchTimeout?: number;
}

export class OptimizedQueue {
  private queue: Queue;
  private worker: Worker | null = null;

  constructor(
    name: string,
    processor: (job: any) => Promise<any>,
    options: OptimizedQueueOptions = {}
  ) {
    // Optimized queue configuration
    const queueOptions: QueueOptions = {
      connection,
      defaultJobOptions: {
        attempts: 3,
        backoff: {
          type: 'exponential',
          delay: 1000,
        },
        removeOnComplete: {
          count: 1000, // Keep last 1000 completed jobs
          age: 3600 * 24, // 24 hours
        },
        removeOnFail: {
          count: 5000, // Keep last 5000 failed jobs
          age: 3600 * 24 * 7, // 7 days
        },
      },
      ...options,
    };

    this.queue = new Queue(name, queueOptions);

    // Create worker with optimized settings
    if (processor) {
      this.worker = new Worker(
        name,
        processor,
        {
          connection,
          concurrency: options.concurrency || 5,
          limiter: {
            max: options.batchSize || 100,
            duration: options.batchTimeout || 60000, // 1 minute
          },
        }
      );
    }
  }

  /**
   * Add job with priority
   */
  async addJob(name: string, data: any, options: any = {}) {
    return await this.queue.add(name, data, {
      priority: options.priority || 0,
      ...options,
    });
  }

  /**
   * Add batch of jobs
   */
  async addBatch(name: string, jobs: any[], options: any = {}) {
    const batch = jobs.map((data, index) => ({
      name: `${name}-${index}`,
      data,
      opts: options,
    }));

    return await this.queue.addBulk(batch);
  }

  /**
   * Get queue statistics
   */
  async getStats() {
    const [waiting, active, completed, failed, delayed] = await Promise.all([
      this.queue.getWaitingCount(),
      this.queue.getActiveCount(),
      this.queue.getCompletedCount(),
      this.queue.getFailedCount(),
      this.queue.getDelayedCount(),
    ]);

    return {
      waiting,
      active,
      completed,
      failed,
      delayed,
    };
  }

  /**
   * Pause queue
   */
  async pause() {
    await this.queue.pause();
    if (this.worker) {
      await this.worker.pause();
    }
  }

  /**
   * Resume queue
   */
  async resume() {
    await this.queue.resume();
    if (this.worker) {
      await this.worker.resume();
    }
  }

  /**
   * Close queue and worker
   */
  async close() {
    await this.queue.close();
    if (this.worker) {
      await this.worker.close();
    }
  }
}

/**
 * Optimized embedding queue
 */
export const embeddingQueue = new OptimizedQueue(
  'embeddings',
  async (job) => {
    const { type, id } = job.data;
    // Embedding processing logic
    console.log(`Processing embedding for ${type}:${id}`);
    // ... embedding generation logic
  },
  {
    concurrency: 3, // Limit concurrent embedding jobs
    batchSize: 50,
    batchTimeout: 30000, // 30 seconds
  }
);

/**
 * Optimized recommendation queue
 */
export const recommendationQueue = new OptimizedQueue(
  'recommendations',
  async (job) => {
    const { userId } = job.data;
    // Recommendation processing logic
    console.log(`Generating recommendations for user ${userId}`);
    // ... recommendation generation logic
  },
  {
    concurrency: 5,
    batchSize: 100,
    batchTimeout: 60000, // 1 minute
  }
);
