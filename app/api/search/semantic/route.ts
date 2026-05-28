export const runtime = 'nodejs';

import { neon } from '@neondatabase/serverless';
import { NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth/get-user';
import { generateEmbedding } from '@/lib/matching/embeddings';
import { findSimilarJobs } from '@/lib/matching/pgvector';
import { getJobSkills } from '@/lib/jobs/service';
import { mapJobRow } from '@/lib/jobs/serialize';
import { toMatchScore } from '@/lib/matching/similarity';

const sql = neon(process.env.DATABASE_URL!);

/**
 * GET /api/search/semantic?q=<query>&page=1&pageSize=20
 *
 * Generates an embedding for the query text and uses pgvector to find
 * the top similar jobs ordered by cosine similarity.
 */
export async function GET(request: Request) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const q = (searchParams.get('q') ?? '').trim();
    const page = Math.max(1, Number(searchParams.get('page') ?? '1') || 1);
    const pageSize = Math.min(50, Math.max(1, Number(searchParams.get('pageSize') ?? '20') || 20));

    if (!q) {
      return NextResponse.json({ jobs: [], total: 0, page, pageSize });
    }

    // Generate embedding for the search query
    const queryEmbedding = await generateEmbedding(q);

    // Use pgvector to find similar jobs
    const offset = (page - 1) * pageSize;
    let similarJobs: { id: string; similarity: number }[] = [];

    try {
      similarJobs = await findSimilarJobs(queryEmbedding, pageSize, offset);
    } catch (pgErr) {
      // pgvector extension may not be enabled — fall back to empty
      console.warn('pgvector query failed (extension may not be enabled):', pgErr);
      return NextResponse.json({ jobs: [], total: 0, page, pageSize, error: 'pgvector not available' });
    }

    if (similarJobs.length === 0) {
      return NextResponse.json({ jobs: [], total: 0, page, pageSize });
    }

    // Fetch full job details for the matched IDs
    const ids = similarJobs.map((j) => j.id);
    const rows = await sql`
      SELECT j.*, ep."companyName" as employer_company
      FROM jobs j
      LEFT JOIN employer_profiles ep ON ep.id = j."employerId"
      WHERE j.id = ANY(${ids}::text[])
    `;

    // Build a similarity map for ordering
    const simMap = new Map(similarJobs.map((j) => [j.id, j.similarity]));

    const jobs = await Promise.all(
      rows.map(async (row) => {
        const skills = await getJobSkills(String(row.id));
        const job = mapJobRow(row as Record<string, unknown>, skills);
        job.matchScore = toMatchScore(simMap.get(job.id) ?? 0);
        return job;
      })
    );

    // Sort by similarity descending (preserving pgvector order)
    jobs.sort((a, b) => (simMap.get(b.id) ?? 0) - (simMap.get(a.id) ?? 0));

    return NextResponse.json({ jobs, total: jobs.length, page, pageSize });
  } catch (error) {
    console.error('Semantic search error:', error);
    return NextResponse.json({ error: 'Semantic search failed' }, { status: 500 });
  }
}
