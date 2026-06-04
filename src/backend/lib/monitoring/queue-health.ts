import { Queue } from 'bullmq';
import { getRedisConnectionConfig } from '@backend/lib/queues/redis';

export interface QueueHealth {
  name: string;
  waiting: number;
  active: number;
  completed: number;
  failed: number;
  delayed: number;
  paused: boolean;
}

export class QueueMonitor {
  private queues: Map<string, Queue> = new Map();

  registerQueue(name: string): Queue {
    if (!this.queues.has(name)) {
      const q = new Queue(name, { connection: getRedisConnectionConfig() });
      this.queues.set(name, q);
    }
    return this.queues.get(name)!;
  }

  async getQueueHealth(queueName: string): Promise<QueueHealth | null> {
    const queue = this.queues.get(queueName);
    if (!queue) return null;
    try {
      const [waiting, active, completed, failed, delayed, paused] = await Promise.all([
        queue.getWaitingCount(),
        queue.getActiveCount(),
        queue.getCompletedCount(),
        queue.getFailedCount(),
        queue.getDelayedCount(),
        queue.isPaused(),
      ]);
      return { name: queueName, waiting, active, completed, failed, delayed, paused };
    } catch {
      return null;
    }
  }

  async getAllQueueHealth(): Promise<QueueHealth[]> {
    const results = await Promise.all(
      Array.from(this.queues.keys()).map((n) => this.getQueueHealth(n))
    );
    return results.filter((h): h is QueueHealth => h !== null);
  }

  async getUnhealthyQueues(): Promise<QueueHealth[]> {
    const all = await this.getAllQueueHealth();
    return all.filter((q) => q.failed > 100 || q.waiting > 1000 || q.paused);
  }

  async clearFailedJobs(queueName: string, limit = 100): Promise<void> {
    const queue = this.queues.get(queueName);
    if (queue) await queue.clean(0, limit, 'failed');
  }

  async retryFailedJobs(queueName: string, limit = 100): Promise<void> {
    const queue = this.queues.get(queueName);
    if (!queue) return;
    const failed = await queue.getFailed(0, limit);
    await Promise.all(failed.map((j) => j.retry()));
  }
}

export const queueMonitor = new QueueMonitor();
