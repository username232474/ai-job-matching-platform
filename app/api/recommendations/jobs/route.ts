import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import jwt from 'jsonwebtoken';
import { recommendationEngine } from '@backend/lib/ai/recommendation-engine';

const SECRET = process.env.JWT_SECRET || 'secret';

async function getUser() {
  const token = (await cookies()).get('auth_token')?.value;
  if (!token) return null;
  try {
    return jwt.verify(token, SECRET) as { id: string; role: string };
  } catch {
    return null;
  }
}

interface JobRecommendation {
  id: string;
  title: string;
  company: string;
  location: string;
  matchScore: number;
}

/**
 * GET /api/recommendations/jobs
 * 
 * Returns job recommendations in a format suitable for the resume-report page.
 * Accepts a `limit` query parameter (default 10).
 * 
 * References Requirements: 4.1, 4.2
 */
export async function GET(request: Request) {
  const user = await getUser();
  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const { searchParams } = new URL(request.url);
    const limit = parseInt(searchParams.get('limit') || '10', 10);

    // Get recommendations from the existing recommendation engine
    const results = await recommendationEngine.getRecommendationsForUser(user.id, limit);

    // Map results to the format expected by resume-report page
    const recommendations: JobRecommendation[] = results.map((result) => {
      const job = result.job as Record<string, unknown>;
      return {
        id: String(job.id ?? ''),
        title: String(job.title ?? 'Unknown role'),
        company: String(
          job.companyName ?? 
          job['companyName'] ?? 
          job.employer_company ?? 
          job.employer_name ?? 
          'Unknown company'
        ),
        location: String(job.location ?? 'Ethiopia'),
        matchScore: Math.min(100, Math.max(0, Math.round(result.matchScore))),
      };
    });

    return NextResponse.json({ recommendations });
  } catch (error) {
    console.error('Error getting job recommendations:', error);
    // Return empty array instead of error to handle gracefully (as per requirements)
    return NextResponse.json({ recommendations: [] });
  }
}
