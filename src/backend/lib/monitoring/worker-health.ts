export interface WorkerHealth {
  workerId: string;
  queue: string;
  status: 'active' | 'idle' | 'failed' | 'stopped';
  lastActivity: Date;
  processedJobs: number;
  failedJobs: number;
  averageProcessingTime: number;
}

export class WorkerMonitor {
  private workers: Map<string, WorkerHealth> = new Map();
  private healthCheckInterval: ReturnType<typeof setInterval> | null = null;

  constructor() {
    this.startHealthChecks();
  }

  registerWorker(workerId: string, queue: string) {
    this.workers.set(workerId, {
      workerId,
      queue,
      status: 'active',
      lastActivity: new Date(),
      processedJobs: 0,
      failedJobs: 0,
      averageProcessingTime: 0,
    });
  }

  updateWorkerStatus(workerId: string, status: WorkerHealth['status']) {
    const worker = this.workers.get(workerId);
    if (worker) {
      worker.status = status;
      worker.lastActivity = new Date();
    }
  }

  recordJobProcessed(workerId: string, processingTime: number, success: boolean) {
    const worker = this.workers.get(workerId);
    if (worker) {
      worker.processedJobs++;
      if (!success) worker.failedJobs++;
      const total = worker.averageProcessingTime * (worker.processedJobs - 1) + processingTime;
      worker.averageProcessingTime = total / worker.processedJobs;
    }
  }

  getWorkerHealth(workerId: string): WorkerHealth | undefined {
    return this.workers.get(workerId);
  }

  getAllWorkerHealth(): WorkerHealth[] {
    return Array.from(this.workers.values());
  }

  getUnhealthyWorkers(): WorkerHealth[] {
    const threshold = 5 * 60 * 1000;
    return Array.from(this.workers.values()).filter((w) => {
      const stale = Date.now() - w.lastActivity.getTime() > threshold;
      return w.status === 'failed' || w.status === 'stopped' || stale;
    });
  }

  private startHealthChecks() {
    this.healthCheckInterval = setInterval(() => {
      const unhealthy = this.getUnhealthyWorkers();
      if (unhealthy.length > 0) {
        console.warn('Unhealthy workers:', unhealthy.map((w) => w.workerId));
      }
    }, 60_000);
  }

  stop() {
    if (this.healthCheckInterval) clearInterval(this.healthCheckInterval);
  }
}

export const workerMonitor = new WorkerMonitor();
