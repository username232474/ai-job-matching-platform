import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import jwt from 'jsonwebtoken';
import { workerMonitor } from '@backend/lib/monitoring/worker-health';

const SECRET = process.env.JWT_SECRET || 'secret';

async function getUser() {
  const token = (await cookies()).get('auth_token')?.value;
  if (!token) return null;
  try {
    return jwt.verify(token, SECRET) as any;
  } catch {
    return null;
  }
}

/**
 * GET /api/admin/workers/health
 * 
 * Returns worker health status for the admin monitoring dashboard.
 * Requires admin role.
 */
export async function GET() {
  try {
    const user = await getUser();
    if (!user || user.role !== 'admin') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const workers = workerMonitor.getAllWorkerHealth();
    const unhealthy = workerMonitor.getUnhealthyWorkers();

    return NextResponse.json({
      workers,
      unhealthy,
      summary: {
        total: workers.length,
        active: workers.filter(w => w.status === 'active').length,
        idle: workers.filter(w => w.status === 'idle').length,
        failed: workers.filter(w => w.status === 'failed').length,
        stopped: workers.filter(w => w.status === 'stopped').length,
      },
    });
  } catch (error) {
    console.error('Error fetching worker health:', error);
    return NextResponse.json(
      { error: 'Failed to fetch worker health data' },
      { status: 500 }
    );
  }
}
