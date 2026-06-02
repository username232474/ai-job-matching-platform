import { Queue, Job } from 'bullmq';

export class RetryRecoverySystem {
  private maxRetries = 3;
  private retryDelays = [1000, 5000, 15000];

  async handleJobFailure<T>(job: Job<T>, error: Error): Promise<boolean> {
    const attempts = job.attemptsMade;
    if (attempts < this.maxRetries) {
      const delay = this.retryDelays[Math.min(attempts, this.retryDelays.length - 1)];
      console.log(`Retrying job ${job.id} (attempt ${attempts + 1}/${this.maxRetries}) after ${delay}ms`);
      await job.moveToDelayed(Date.now() + delay);
      return true;
    }
    console.error(`Job ${job.id} failed after ${this.maxRetries} attempts:`, error);
    await job.moveToFailed(new Error(`Max retries exceeded: ${error.message}`), 'max-retries-exceeded');
    return false;
  }

  async recoverStuckJobs(queue: Queue, stuckThreshold = 3_600_000): Promise<void> {
    const activeJobs = await queue.getActive(0, 100);
    for (const job of activeJobs) {
      const processedOn = (job.data as Record<string, unknown>).processedOn as number | undefined ?? job.timestamp;
      if (Date.now() - processedOn > stuckThreshold) {
        console.warn(`Stuck job ${job.id}, moving back to wait`);
        await job.moveToWait();
      }
    }
  }

  async cleanupOldJobs(queue: Queue, ageThreshold = 7 * 24 * 3_600_000): Promise<void> {
    const cutoff = Date.now() - ageThreshold;
    await queue.clean(cutoff, 1000, 'completed');
    await queue.clean(cutoff, 1000, 'failed');
  }

  setMaxRetries(n: number) { this.maxRetries = n; }
  setRetryDelays(d: number[]) { this.retryDelays = d; }
}

export const retryRecovery = new RetryRecoverySystem();
