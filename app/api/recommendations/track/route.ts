export const runtime = 'nodejs';

import { neon } from '@neondatabase/serverless';
import { NextResponse } from 'next/server';
import { getCurrentUser } from '@backend/lib/auth/get-user';
import { newId } from '@backend/lib/db/ids';

const sql = neon(process.env.DATABASE_URL!);

/**
 * POST /api/recommendations/track
 * 
 * Tracks user interactions with recommendations for behavioral learning.
 * Events: click, save, apply, ignore, dismiss
 */
export async function POST(request: Request) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await request.json();
    const { jobId, eventType, matchScore } = body;

    if (!jobId || !eventType) {
      return NextResponse.json({ error: 'jobId and eventType are required' }, { status: 400 });
    }

    const validEventTypes = ['click', 'save', 'apply', 'ignore', 'dismiss'];
    if (!validEventTypes.includes(eventType)) {
      return NextResponse.json({ error: 'Invalid event type' }, { status: 400 });
    }

    // Store recommendation interaction event
    const eventId = newId('rie');
    await sql`
      INSERT INTO recommendation_events (id, "userId", "jobId", "eventType", "matchScore", "createdAt")
      VALUES (${eventId}, ${user.id}, ${jobId}, ${eventType}, ${matchScore || null}, NOW())
    `;

    // Update behavioral scores based on interaction
    if (eventType === 'click' || eventType === 'save' || eventType === 'apply') {
      // Positive interaction - could boost similar jobs in future
      // This is handled by the behavioral scoring system
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Recommendation tracking error:', error);
    return NextResponse.json({ error: 'Failed to track recommendation' }, { status: 500 });
  }
}
