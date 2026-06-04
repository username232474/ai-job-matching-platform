import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import jwt from 'jsonwebtoken';
import { careerIntelligence } from '@backend/lib/ai/career-intelligence';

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

  try {
    let data;

    switch (type) {
      case 'path':
        data = await careerIntelligence.getCareerPath(user.id);
        break;
      case 'recommendations':
        data = await careerIntelligence.getCareerRecommendations(user.id);
        break;
      case 'market':
        const skill = searchParams.get('skill') || undefined;
        data = await careerIntelligence.getMarketIntelligence(skill);
        break;
      default:
        return NextResponse.json({ error: 'Invalid type parameter' }, { status: 400 });
    }

    return NextResponse.json({ data, type });
  } catch (error) {
    console.error('Error getting career intelligence:', error);
    return NextResponse.json({ error: 'Failed to get career intelligence' }, { status: 500 });
  }
}
