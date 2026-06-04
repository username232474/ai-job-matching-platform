import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import jwt from 'jsonwebtoken';
import { matchAnalytics } from '@backend/lib/analytics/match-analytics';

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
  const type = searchParams.get('type') || 'recommendations';
  const days = parseInt(searchParams.get('days') || '30');
  const userId = searchParams.get('userId') || user.id;

  try {
    let data;

    switch (type) {
      case 'recommendations':
        data = await matchAnalytics.getRecommendationAnalytics(userId, days);
        break;
      case 'search':
        data = await matchAnalytics.getSearchAnalytics(userId, days);
        break;
      case 'quality':
        data = await matchAnalytics.getRecommendationQualityMetrics();
        break;
      case 'engagement':
        data = await matchAnalytics.getUserEngagementScore(userId);
        break;
      case 'skills':
        data = await matchAnalytics.getSkillDemandAnalytics();
        break;
      default:
        return NextResponse.json({ error: 'Invalid type parameter' }, { status: 400 });
    }

    return NextResponse.json({ data, type });
  } catch (error) {
    console.error('Error getting analytics:', error);
    return NextResponse.json({ error: 'Failed to get analytics' }, { status: 500 });
  }
}
