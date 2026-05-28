export const runtime = 'nodejs';

import { neon } from '@neondatabase/serverless';
import { NextResponse } from 'next/server';
import { getCurrentUser, requireRole } from '@/lib/auth/get-user';
import { mapJobRow } from '@/lib/jobs/serialize';
import { getJobSkills, getProfileEmbedding, refreshUserProfileEmbedding } from '@/lib/jobs/service';
import { embeddingFromJson } from '@/lib/matching/embeddings';
import { cosineSimilarity, toMatchScore } from '@/lib/matching/similarity';
import type { JobRecommendation } from '@/lib/types/jobs';

const sql = neon(process.env.DATABASE_URL!);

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
      LIMIT 20
    `;

    let profileEmbedding = await getProfileEmbedding(user.id);
    if (!profileEmbedding) {
      try {
        profileEmbedding = await refreshUserProfileEmbedding(user.id);
      } catch {
        profileEmbedding = null;
      }
    }

    const scored: JobRecommendation[] = [];

    for (const row of rows) {
      const skills = await getJobSkills(String(row.id));
      const job = mapJobRow(row as Record<string, unknown>, skills);
      let matchScore = 65;
      if (profileEmbedding && row.jobEmbedding) {
        const jobEmb = embeddingFromJson(row.jobEmbedding as string);
        if (jobEmb) {
          matchScore = toMatchScore(cosineSimilarity(profileEmbedding, jobEmb));
        }
      }
      job.matchScore = matchScore;
      scored.push({
        job,
        matchScore,
        reason:
          matchScore >= 80
            ? 'Strong skill overlap'
            : matchScore >= 65
              ? 'Good fit for your profile'
              : 'Trending in your field',
      });
    }

    scored.sort((a, b) => b.matchScore - a.matchScore);
    return NextResponse.json({ recommendations: scored.slice(0, 5) });
  } catch (error) {
    console.error('Recommendations error:', error);
    return NextResponse.json({ error: 'Failed to fetch recommendations' }, { status: 500 });
  }
}
