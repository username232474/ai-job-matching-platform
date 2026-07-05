import { sql } from '@backend/lib/db/client';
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

export async function GET() {
  try {
    const user = await getUser();
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Get all applications with match scores
    const applications = await sql`
      SELECT match_score, status, "createdAt"
      FROM applications
      WHERE "jobSeekerId" = ${user.id}
    `;

    // Calculate recommendation effectiveness
    const totalRecommendations = applications.length;
    const appliedRecommendations = applications.filter(a => a.match_score && Number(a.match_score) >= 60).length;
    const hiredRecommendations = applications.filter(a => a.status === 'hired').length;
    
    // Match score distribution
    const scoreDistribution = {
      excellent: applications.filter(a => Number(a.match_score) >= 80).length,
      good: applications.filter(a => Number(a.match_score) >= 60 && Number(a.match_score) < 80).length,
      fair: applications.filter(a => Number(a.match_score) >= 40 && Number(a.match_score) < 60).length,
      poor: applications.filter(a => Number(a.match_score) < 40).length,
    };

    // Average match score over time (last 30 days)
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
    
    const recentMatches = applications.filter(a => new Date(String(a.createdAt)) >= thirtyDaysAgo);
    const avgRecentMatch = recentMatches.length > 0
      ? recentMatches.reduce((sum, a) => sum + (parseFloat(String(a.match_score)) || 0), 0) / recentMatches.length
      : 0;

    // Success rate by match score bracket
    const successByScore = {
      '80-100%': applications.filter(a => Number(a.match_score) >= 80 && a.status === 'hired').length,
      '60-79%': applications.filter(a => Number(a.match_score) >= 60 && Number(a.match_score) < 80 && a.status === 'hired').length,
      '40-59%': applications.filter(a => Number(a.match_score) >= 40 && Number(a.match_score) < 60 && a.status === 'hired').length,
      '0-39%': applications.filter(a => Number(a.match_score) < 40 && a.status === 'hired').length,
    };

    // Recommendation accuracy (applications that led to interviews)
    const interviewRate = totalRecommendations > 0
      ? Math.round((applications.filter(a => a.status === 'reviewed' || a.status === 'shortlisted' || a.status === 'hired').length / totalRecommendations) * 100)
      : 0;

    // AI effectiveness score
    const aiEffectiveness = Math.round(
      (successByScore['80-100%'] * 1.0 +
       successByScore['60-79%'] * 0.8 +
       successByScore['40-59%'] * 0.4 +
       successByScore['0-39%'] * 0.1) / totalRecommendations * 100
    ) || 0;

    return NextResponse.json({
      success: true,
      analytics: {
        summary: {
          totalRecommendations,
          appliedRecommendations,
          hiredRecommendations,
          interviewRate,
          aiEffectiveness,
          avgMatchScore: Math.round(avgRecentMatch),
        },
        scoreDistribution,
        successByScore,
        recommendations: {
          improvement: aiEffectiveness < 70 
            ? "Add more skills to your profile for better matches"
            : "Your profile is well-optimized! Keep applying to recommended jobs",
          tips: [
            "Complete your profile with all skills",
            "Add years of experience to each skill",
            "Upload a detailed resume",
            "Apply to jobs with 70%+ match score",
          ],
        },
      }
    });
  } catch (error) {
    console.error('Recommendations analytics error:', error);
    return NextResponse.json({ error: 'Failed to fetch analytics' }, { status: 500 });
  }
}
