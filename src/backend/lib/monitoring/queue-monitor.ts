import { Queue } from 'bullmq';
import {
  QUEUE_NAMES,
  getEmbeddingQueue,
  getResumeParsingQueue,
  getRecommendationQueue,
  getBehavioralLearningQueue,
  getNotificationQueue,
  getAnalyticsQueue,
} from '../queues';

export interface QueueMetrics {
  name: string;
  waiting: number;
  active: number;
  completed: number;
  failed: number;
  delayed: number;
  paused: boolean;
}

export class QueueMonitorService {
  private getQueues(): Map<string, Queue | null> {
    const m = new Map<string, Queue | null>();
    m.set(QUEUE_NAMES.EMBEDDING_GENERATION, getEmbeddingQueue());
    m.set(QUEUE_NAMES.RESUME_PARSING, getResumeParsingQueue());
    m.set(QUEUE_NAMES.RECOMMENDATION_UPDATE, getRecommendationQueue());
    m.set(QUEUE_NAMES.BEHAVIORAL_LEARNING, getBehavioralLearningQueue());
    m.set(QUEUE_NAMES.NOTIFICATIONS, getNotificationQueue());
    m.set(QUEUE_NAMES.ANALYTICS, getAnalyticsQueue());
    return m;
  }

  async getAllQueueMetrics(): Promise<QueueMetrics[]> {
    const metrics: QueueMetrics[] = [];
    for (const [name, queue] of this.getQueues()) {
      if (!queue) {
        metrics.push({ name, waiting: 0, active: 0, completed: 0, failed: 0, delayed: 0, paused: false });
        continue;
      }
      try {
        const [waiting, active, completed, failed, delayed, paused] = await Promise.all([
          queue.getWaitingCount(),
          queue.getActiveCount(),
          queue.getCompletedCount(),
          queue.getFailedCount(),
          queue.getDelayedCount(),
          queue.isPaused(),
        ]);
        metrics.push({ name, waiting, active, completed, failed, delayed, paused });
      } catch {
        metrics.push({ name, waiting: 0, active: 0, completed: 0, failed: 0, delayed: 0, paused: false });
      }
    }
    return metrics;
  }

  async getQueueMetrics(queueName: string): Promise<QueueMetrics | null> {
    const queue = this.getQueues().get(queueName);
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

  async getFailedJobs(queueName: string, limit = 10): Promise<unknown[]> {
    const queue = this.getQueues().get(queueName);
    if (!queue) return [];
    try {
      const jobs = await queue.getFailed(0, limit - 1);
      return jobs.map((j) => ({
        id: j.id,
        name: j.name,
        data: j.data,
        failedReason: j.failedReason,
        attemptsMade: j.attemptsMade,
        timestamp: j.timestamp,
      }));
    } catch {
      return [];
    }
  }

  async retryFailedJob(queueName: string, jobId: string): Promise<boolean> {
    const queue = this.getQueues().get(queueName);
    if (!queue) return false;
    try {
      const job = await queue.getJob(jobId);
      if (job) { await job.retry(); return true; }
      return false;
    } catch {
      return false;
    }
  }

  async cleanQueue(queueName: string, grace = 5000): Promise<number> {
    const queue = this.getQueues().get(queueName);
    if (!queue) return 0;
    try {
      const removed = await queue.clean(grace, 0, 'completed');
      return Array.isArray(removed) ? removed.length : 0;
    } catch {
      return 0;
    }
  }

  async pauseQueue(queueName: string): Promise<boolean> {
    const queue = this.getQueues().get(queueName);
    if (!queue) return false;
    try { await queue.pause(); return true; } catch { return false; }
  }

  async resumeQueue(queueName: string): Promise<boolean> {
    const queue = this.getQueues().get(queueName);
    if (!queue) return false;
    try { await queue.resume(); return true; } catch { return false; }
  }

  async getHealthStatus(): Promise<{ healthy: boolean; queues: QueueMetrics[]; issues: string[] }> {
    const metrics = await this.getAllQueueMetrics();
    const issues: string[] = [];
    for (const m of metrics) {
      if (m.waiting > 1000) issues.push(`Queue ${m.name} has ${m.waiting} waiting jobs`);
      if (m.failed > 100) issues.push(`Queue ${m.name} has ${m.failed} failed jobs`);
    }
    return { healthy: issues.length === 0, queues: metrics, issues };
  }
}

export const queueMonitor = new QueueMonitorService();
