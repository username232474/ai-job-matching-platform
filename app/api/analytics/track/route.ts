import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import jwt from 'jsonwebtoken';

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

// Store events in memory (in production, use Redis or database)
const eventsStore: any[] = [];

export async function POST(request: Request) {
  try {
    const user = await getUser();
    const { event, properties, sessionId } = await request.json();

    const eventData = {
      id: Math.random().toString(36).substring(7),
      userId: user?.id || 'anonymous',
      sessionId,
      event,
      properties,
      timestamp: new Date().toISOString(),
    };

    eventsStore.push(eventData);

    // Keep only last 10,000 events
    while (eventsStore.length > 10000) {
      eventsStore.shift();
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Track error:', error);
    return NextResponse.json({ error: 'Failed to track event' }, { status: 500 });
  }
}

export async function GET() {
  try {
    // Get analytics summary
    const summary: Record<string, number> = {};
    for (const event of eventsStore) {
      summary[event.event] = (summary[event.event] || 0) + 1;
    }

    return NextResponse.json({
      totalEvents: eventsStore.length,
      summary,
      recentEvents: eventsStore.slice(-50),
    });
  } catch (error) {
    return NextResponse.json({ error: 'Failed to get events' }, { status: 500 });
  }
}
