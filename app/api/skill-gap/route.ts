import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import jwt from 'jsonwebtoken';
import { skillGapAnalysis } from '@backend/lib/ai/skill-gap-analysis';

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
  const jobId = searchParams.get('jobId');

  if (!jobId) {
    return NextResponse.json({ error: 'Job ID is required' }, { status: 400 });
  }

  try {
    const analysis = await skillGapAnalysis.analyzeSkillGap(user.id, jobId);
    return NextResponse.json({ analysis });
  } catch (error) {
    console.error('Error analyzing skill gap:', error);
    return NextResponse.json({ error: 'Failed to analyze skill gap' }, { status: 500 });
  }
}
