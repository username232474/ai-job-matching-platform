import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import jwt from 'jsonwebtoken';
import { recommendationEngine } from '@backend/lib/ai/recommendation-engine';
import { behavioralLearning } from '@backend/lib/ai/behavioral-learning';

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

  const { searchParams } = new URL(request.url);
  const limit = parseInt(searchParams.get('limit') || '10');

  try {
    // Get AI-powered recommendations
    const recommendations = await recommendationEngine.getRecommendationsForUser(user.id, limit);

    return NextResponse.json({ recommendations });
  } catch (error) {
    console.error('Error getting recommendations:', error);
    return NextResponse.json({ error: 'Failed to get recommendations' }, { status: 500 });
  }
}

export async function POST(request: Request) {
  const user = await getUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  try {
    const body = await request.json();
    const { eventType, jobId, matchScore } = body;

    // Track recommendation event for behavioral learning
    await behavioralLearning.trackRecommendationEvent({
      userId: user.id,
      jobId,
      eventType,
      matchScore,
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Error tracking recommendation event:', error);
    return NextResponse.json({ error: 'Failed to track event' }, { status: 500 });
  }
}
