export const runtime = 'nodejs';

import { neon } from '@neondatabase/serverless';
import { NextResponse } from 'next/server';
import { getCurrentUser, requireRole } from '@/lib/auth/get-user';
import { mapJobRow } from '@/lib/jobs/serialize';
import { getJobSkills, refreshUserProfileEmbedding } from '@/lib/jobs/service';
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
      SELECT j.*, u.name as employer_name
      FROM jobs j
      LEFT JOIN users u ON u.id = j.employer_id
      WHERE j.is_active = true
      ORDER BY j.created_at DESC
      LIMIT 20
    `;

    let profileEmbedding: number[] | null = null;
    try {
      profileEmbedding = await refreshUserProfileEmbedding(user.id);
    } catch {
      profileEmbedding = null;
    }

    const scored: JobRecommendation[] = [];

    for (const row of rows) {
      const skills = await getJobSkills(Number(row.id));
      const job = mapJobRow(row as Record<string, unknown>, skills);
      let matchScore = 65;
      if (profileEmbedding) {
        const jobEmb = embeddingFromJson(row.embedding as string | null);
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
    const recommendations = scored.slice(0, 5);

    return NextResponse.json({ recommendations });
  } catch (error) {
    console.error('Recommendations error:', error);
    return NextResponse.json({ error: 'Failed to fetch recommendations' }, { status: 500 });
  }
}
