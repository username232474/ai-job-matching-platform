export const runtime = 'nodejs';

import { sql } from '@backend/lib/db/client';
import { NextResponse } from 'next/server';
import { getCurrentUser, requireRole } from '@backend/lib/auth/get-user';
import { mapJobRow } from '@backend/lib/jobs/serialize';
import {
  getJobSkills,
  getProfileEmbedding,
  refreshUserProfileEmbedding,
  getUserSkills,
  computeMatchScore,
  userHasNoExperience,
} from '@backend/lib/jobs/service';
import type { JobRecommendation } from '@shared/types/jobs';

function generateExplanation(
  matchScore: number,
  jobSkills: string[],
  userSkills: { name: string; proficiency: string }[],
  behavioralScore: number
) {
  const un = userSkills.map(s => s.name.toLowerCase());
  const matchingSkills = jobSkills.filter(s =>
    un.some(u => u.includes(s.toLowerCase()) || s.toLowerCase().includes(u))
  );
  const missingSkills = jobSkills.filter(s =>
    !un.some(u => u.includes(s.toLowerCase()) || s.toLowerCase().includes(u))
  ).slice(0, 3);

  let primaryReason: string;
  let confidence: 'high' | 'medium' | 'low';
  if (matchScore >= 85)      { primaryReason = 'Excellent match based on your skills and experience'; confidence = 'high'; }
  else if (matchScore >= 70) { primaryReason = 'Strong alignment with your profile'; confidence = 'high'; }
  else if (matchScore >= 55) { primaryReason = 'Good fit with some skill development needed'; confidence = 'medium'; }
  else                       { primaryReason = 'Potential opportunity worth exploring'; confidence = 'low'; }

  if (behavioralScore > 0.5) primaryReason += ' (based on your interaction history)';
  return { primaryReason, matchingSkills, missingSkills, confidence };
}

export async function GET() {
  try {
    const user = requireRole(await getCurrentUser(), ['job_seeker', 'admin']);
    if (!user) {
      return NextResponse.json({ error: 'Job seeker access required' }, { status: 403 });
    }

    const rows = await sql`
      SELECT j.*, ep."companyName" AS employer_company
      FROM jobs j
      LEFT JOIN employer_profiles ep ON ep.id = j."employerId"
      WHERE j."isActive" = true
      ORDER BY j."createdAt" DESC
      LIMIT 15
    `;

    // Pre-load profile embedding + no-experience flag once
    let profileEmbedding = await getProfileEmbedding(user.id);
    if (!profileEmbedding) {
      refreshUserProfileEmbedding(user.id).catch(() => {});
    }

    const userSkills = await getUserSkills(user.id);
    const noExperience = await userHasNoExperience(user.id);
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

      // Use shared scoring function — same result as job detail page
      const matchScore = await computeMatchScore(user.id, jobId, {
        profileEmbedding,
        jobEmbeddingJson: (row.job_embedding ?? row.jobEmbedding) as string | null,
        jobSkills: skills,
        userSkills,
        noExperience,
        jobExperienceLevel: row.experienceLevel as string | null,
      });

      job.matchScore = matchScore;

      // Behavioral score for explanation label only (already factored into matchScore)
      const bScore = userSkills.length > 0 ? 0 : 0;
      const explanation = generateExplanation(matchScore, skills.map(s => s.name), userSkills, bScore);

      scored.push({ job, matchScore, reason: explanation.primaryReason, explanation });
    }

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
