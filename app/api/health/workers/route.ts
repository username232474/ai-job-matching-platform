import { NextResponse } from 'next/server';
import { workerMonitor } from '@backend/lib/monitoring/worker-health';

/**
 * GET /api/health/workers
 *
 * Public health check endpoint for infrastructure monitoring (load balancers,
 * uptime checks, etc.). No authentication required.
 *
 * Returns HTTP 200 when workers are reachable, regardless of individual worker
 * status, so that infrastructure probes don't falsely flag the process as down.
 */
export async function GET() {
  try {
    const workers = workerMonitor.getAllWorkerHealth();

    return NextResponse.json(
      {
        status: 'ok',
        workers,
        timestamp: new Date().toISOString(),
      },
      { status: 200 }
    );
  } catch (error) {
    console.error('Error fetching worker health:', error);
    return NextResponse.json(
      {
        status: 'error',
        workers: [],
        timestamp: new Date().toISOString(),
        error: 'Failed to fetch worker health data',
      },
      { status: 500 }
    );
  }
}
