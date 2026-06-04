import { NextResponse } from 'next/server';
import { workerMonitor } from '@backend/lib/monitoring/worker-health';
import { queueMonitor } from '@backend/lib/monitoring/queue-health';

export async function GET() {
  try {
    const workerHealth = workerMonitor.getAllWorkerHealth();
    const queueHealth = await queueMonitor.getAllQueueHealth();
    const unhealthyWorkers = workerMonitor.getUnhealthyWorkers();
    const unhealthyQueues = await queueMonitor.getUnhealthyQueues();

    return NextResponse.json({
      workers: {
        total: workerHealth.length,
        healthy: workerHealth.length - unhealthyWorkers.length,
        unhealthy: unhealthyWorkers.length,
        details: workerHealth,
      },
      queues: {
        total: queueHealth.length,
        healthy: queueHealth.length - unhealthyQueues.length,
        unhealthy: unhealthyQueues.length,
        details: queueHealth,
      },
      alerts: {
        unhealthyWorkers,
        unhealthyQueues,
      },
    });
  } catch (error) {
    console.error('Error fetching monitoring data:', error);
    return NextResponse.json(
      { error: 'Failed to fetch monitoring data' },
      { status: 500 }
    );
  }
}
