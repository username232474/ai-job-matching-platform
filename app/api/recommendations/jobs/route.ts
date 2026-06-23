export const runtime = 'nodejs';

import { sql } from '@backend/lib/db/client';
import { NextResponse } from 'next/server';
import { getCurrentUser, requireRole } from '@backend/lib/auth/get-user';
import { mapJobRow } from '@backend/lib/jobs/serialize';
import { getJobSkills, getProfileEmbedding, refreshUserProfileEmbedding, getUserSkills } from '@backend/lib/jobs/service';
import { embeddingFromJson } from '@backend/lib/matching/embeddings';
import { cosineSimilarity, toMatchScore } from '@backend/lib/matching/similarity';
import { getBehavioralScore } from '@backend/lib/search/behavioral';
import type { JobRecommendation } from '@shared/types/jobs';


/**
 * Generate detailed explanation for recommendation
 */
function generateRecommendationExplanation(
  matchScore: number,
  jobSkills: string[],
  userSkills: { name: string; proficiency: string }[],
  behavioralScore: number
): {
  primaryReason: string;
  matchingSkills: string[];
  missingSkills: string[];
  confidence: 'high' | 'medium' | 'low';
} {
  const userSkillNames = userSkills.map(s => s.name.toLowerCase());
  
  const matchingSkills = jobSkills.filter(skill => 
    userSkillNames.some(userSkillName => 
      userSkillName.includes(skill.toLowerCase()) ||
      skill.toLowerCase().includes(userSkillName)
    )
  );

  const missingSkills = jobSkills.filter(skill => 
    !userSkillNames.some(userSkillName => 
      userSkillName.includes(skill.toLowerCase()) ||
      skill.toLowerCase().includes(userSkillName)
    )
  ).slice(0, 3);

  let primaryReason = '';
  let confidence: 'high' | 'medium' | 'low' = 'low';

  if (matchScore >= 85) {
    primaryReason = 'Excellent match based on your skills and experience';
    confidence = 'high';
  } else if (matchScore >= 70) {
    primaryReason = 'Strong alignment with your profile';
    confidence = 'high';
  } else if (matchScore >= 55) {
    primaryReason = 'Good fit with some skill development needed';
    confidence = 'medium';
  } else {
    primaryReason = 'Potential opportunity worth exploring';
    confidence = 'low';
  }

  if (behavioralScore > 0.5) {
    primaryReason += ' (based on your interaction history)';
  }

  return {
    primaryReason,
    matchingSkills,
    missingSkills,
    confidence,
  };
}

export async function GET() {
  try {
    const user = requireRole(await getCurrentUser(), ['job_seeker', 'admin']);
    if (!user) {
      return NextResponse.json({ error: 'Job seeker access required' }, { status: 403 });
    }

    const rows = await sql`
      SELECT j.*, ep."companyName" as employer_company
      FROM jobs j
      LEFT JOIN employer_profiles ep ON ep.id = j."employerId"
      WHERE j."isActive" = true
      ORDER BY j."createdAt" DESC
      LIMIT 15
    `;

    let profileEmbedding = await getProfileEmbedding(user.id);
    if (!profileEmbedding) {
      // Refresh embeddings in background — do not block dashboard load (Transformers can be slow)
      refreshUserProfileEmbedding(user.id).catch(() => {});
    }

    const userSkills = await getUserSkills(user.id);
    const scored: JobRecommendation[] = [];

    const skillCache = new Map<string, Awaited<ReturnType<typeof getJobSkills>>>();

    for (const row of rows) {
      const jobId = String(row.id);
      let skills = skillCache.get(jobId);
      if (!skills) {
        skills = await getJobSkills(jobId);
        skillCache.set(jobId, skills);
      }
      const job = mapJobRow(row as Record<string, unknown>, skills);
      
      // Semantic score from embeddings when available
      let semanticScore = 0;
      if (profileEmbedding && row.jobEmbedding) {
        const jobEmb = embeddingFromJson(row.jobEmbedding as string);
        if (jobEmb) {
          semanticScore = cosineSimilarity(profileEmbedding, jobEmb);
        }
      }

      // Skill overlap fallback when embeddings missing
      if (semanticScore === 0 && skills.length > 0 && userSkills.length > 0) {
        const jobNames = skills.map((s) => s.name.toLowerCase());
        const userNames = userSkills.map((s) => s.name.toLowerCase());
        const matched = jobNames.filter((n) =>
          userNames.some((u) => u.includes(n) || n.includes(u))
        ).length;
        semanticScore = matched / jobNames.length;
      }

      // Get behavioral score
      const behavioralScore = await getBehavioralScore(user.id, String(row.id));

      // Calculate hybrid score (70% semantic, 30% behavioral)
      const hybridScore = (semanticScore * 0.7) + (behavioralScore * 0.3);
      const matchScore = toMatchScore(hybridScore);

      job.matchScore = matchScore;

      // Generate detailed explanation
      const explanation = generateRecommendationExplanation(
        matchScore,
        skills.map(s => s.name),
        userSkills,
        behavioralScore
      );

      scored.push({
        job,
        matchScore,
        reason: explanation.primaryReason,
        explanation,
      });
    }

    // Sort by match score descending
    scored.sort((a, b) => b.matchScore - a.matchScore);

    return NextResponse.json({ 
      recommendations: scored.slice(0, 10),
      total: scored.length,
      hasProfileEmbedding: !!profileEmbedding,
    });
  } catch (error) {
    console.error('Recommendations error:', error);
    return NextResponse.json({ error: 'Failed to fetch recommendations' }, { status: 500 });
  }
}
