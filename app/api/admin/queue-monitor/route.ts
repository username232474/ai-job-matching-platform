import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import jwt from 'jsonwebtoken';
import { queueMonitor } from '@backend/lib/monitoring/queue-monitor';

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

export async function GET(request: Request) {
  const user = await getUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  // Check if user is admin
  if (user.role !== 'admin') {
    return NextResponse.json({ error: 'Forbidden - Admin only' }, { status: 403 });
  }

  const { searchParams } = new URL(request.url);
  const type = searchParams.get('type') || 'all';
  const queueName = searchParams.get('queueName');

  try {
    let data;

    switch (type) {
      case 'all':
        data = await queueMonitor.getAllQueueMetrics();
        break;
      case 'queue':
        if (!queueName) {
          return NextResponse.json({ error: 'Queue name is required' }, { status: 400 });
        }
        data = await queueMonitor.getQueueMetrics(queueName);
        break;
      case 'health':
        data = await queueMonitor.getHealthStatus();
        break;
      case 'failed':
        if (!queueName) {
          return NextResponse.json({ error: 'Queue name is required' }, { status: 400 });
        }
        const limit = parseInt(searchParams.get('limit') || '10');
        data = await queueMonitor.getFailedJobs(queueName, limit);
        break;
      default:
        return NextResponse.json({ error: 'Invalid type parameter' }, { status: 400 });
    }

    return NextResponse.json({ data, type });
  } catch (error) {
    console.error('Error getting queue metrics:', error);
    return NextResponse.json({ error: 'Failed to get queue metrics' }, { status: 500 });
  }
}

export async function POST(request: Request) {
  const user = await getUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  // Check if user is admin
  if (user.role !== 'admin') {
    return NextResponse.json({ error: 'Forbidden - Admin only' }, { status: 403 });
  }

  try {
    const body = await request.json();
    const { action, queueName, jobId, grace } = body;

    let result;

    switch (action) {
      case 'retry':
        if (!queueName || !jobId) {
          return NextResponse.json({ error: 'Queue name and job ID are required' }, { status: 400 });
        }
        result = await queueMonitor.retryFailedJob(queueName, jobId);
        break;
      case 'clean':
        if (!queueName) {
          return NextResponse.json({ error: 'Queue name is required' }, { status: 400 });
        }
        result = await queueMonitor.cleanQueue(queueName, grace || 5000);
        break;
      case 'pause':
        if (!queueName) {
          return NextResponse.json({ error: 'Queue name is required' }, { status: 400 });
        }
        result = await queueMonitor.pauseQueue(queueName);
        break;
      case 'resume':
        if (!queueName) {
          return NextResponse.json({ error: 'Queue name is required' }, { status: 400 });
        }
        result = await queueMonitor.resumeQueue(queueName);
        break;
      default:
        return NextResponse.json({ error: 'Invalid action parameter' }, { status: 400 });
    }

    return NextResponse.json({ success: true, result });
  } catch (error) {
    console.error('Error performing queue action:', error);
    return NextResponse.json({ error: 'Failed to perform queue action' }, { status: 500 });
  }
}
