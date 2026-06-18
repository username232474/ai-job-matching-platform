export const runtime = 'nodejs';

import { neon } from '@neondatabase/serverless';
import { NextResponse } from 'next/server';
import { getCurrentUser } from '@backend/lib/auth/get-user';
import { generateEmbedding } from '@backend/lib/matching/embeddings';
import { findSimilarJobs } from '@backend/lib/matching/pgvector';
import { getJobSkills } from '@backend/lib/jobs/service';
import { mapJobRow } from '@backend/lib/jobs/serialize';
import { toMatchScore } from '@backend/lib/matching/similarity';
import { hybridScore, keywordScore } from '@backend/lib/search/ranking';
import { getBehavioralScore } from '@backend/lib/search/behavioral';
import { expandQuery } from '@backend/lib/search/synonyms';
import { logSearchEvent } from '@backend/lib/search/analytics';

const sql = neon(process.env.DATABASE_URL!);

/**
 * GET /api/search/semantic?q=<query>&page=1&pageSize=20
 *
 * Generates an embedding for the query text and uses pgvector to find
 * the top similar jobs ordered by cosine similarity with hybrid ranking.
 */
export async function GET(request: Request) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    let q = (searchParams.get('q') ?? '').trim();
    const page = Math.max(1, Number(searchParams.get('page') ?? '1') || 1);
    const pageSize = Math.min(50, Math.max(1, Number(searchParams.get('pageSize') ?? '20') || 20));

    if (!q) {
      return NextResponse.json({ jobs: [], total: 0, page, pageSize });
    }

    // Expand query with synonyms for better matching
    const expandedQuery = expandQuery(q);

    // Generate embedding for the search query
    const queryEmbedding = await generateEmbedding(expandedQuery);

    // Use pgvector to find similar jobs
    const offset = (page - 1) * pageSize;
    let similarJobs: { id: string; similarity: number }[] = [];

    try {
      similarJobs = await findSimilarJobs(queryEmbedding, pageSize * 2, offset); // Get more for re-ranking
    } catch (pgErr) {
      // pgvector extension may not be enabled — fall back to empty
      console.warn('pgvector query failed (extension may not be enabled):', pgErr);
      return NextResponse.json({ jobs: [], total: 0, page, pageSize, error: 'pgvector not available' });
    }

    if (similarJobs.length === 0) {
      // Log search event even with no results
      await logSearchEvent({
        userId: user.id,
        query: q,
        filters: {},
        resultCount: 0,
        page,
      });
      return NextResponse.json({ jobs: [], total: 0, page, pageSize });
    }

    // Fetch full job details for the matched IDs (text or numeric)
    const ids = similarJobs.map((j) => j.id);
    let rows: Record<string, unknown>[] = [];
    try {
      rows = (await sql`
        SELECT j.*, ep."companyName" as employer_company
        FROM jobs j
        LEFT JOIN employer_profiles ep ON ep.id = j."employerId"
        WHERE j.id = ANY(${ids})
      `) as Record<string, unknown>[];
    } catch {
      rows = (await sql`
        SELECT j.*, ep.company_name as employer_company
        FROM jobs j
        LEFT JOIN employer_profiles ep ON ep.id = j.employer_id
        WHERE j.id::text = ANY(${ids})
      `) as Record<string, unknown>[];
    }

    // Build a similarity map for ordering
    const simMap = new Map(similarJobs.map((j) => [j.id, j.similarity]));

    const jobs = await Promise.all(
      rows.map(async (row) => {
        const skills = await getJobSkills(String(row.id));
        const job = mapJobRow(row as Record<string, unknown>, skills);
        
        // Calculate keyword score
        const keywordMatchScore = keywordScore(q, `${job.title} ${job.description} ${skills.map(s => s.name).join(' ')}`);
        
        // Get behavioral score
        const behavioralScore = await getBehavioralScore(user.id, job.id);
        
        // Calculate hybrid score
        const semanticScore = simMap.get(job.id) ?? 0;
        const finalScore = hybridScore({
          semantic: semanticScore,
          keyword: keywordMatchScore,
          behavioral: behavioralScore,
          weights: { semantic: 0.65, keyword: 0.25, behavioral: 0.1 },
        });
        
        job.matchScore = toMatchScore(finalScore);
        return job;
      })
    );

    // Sort by hybrid score descending
    jobs.sort((a, b) => (b.matchScore ?? 0) - (a.matchScore ?? 0));

    // Paginate the re-ranked results
    const paginatedJobs = jobs.slice(0, pageSize);

    // Log search event for analytics
    await logSearchEvent({
      userId: user.id,
      query: q,
      filters: {},
      resultCount: paginatedJobs.length,
      page,
    });

    return NextResponse.json({ 
      jobs: paginatedJobs, 
      total: jobs.length, 
      page, 
      pageSize,
      queryExpanded: expandedQuery !== q,
    });
  } catch (error) {
    console.error('Semantic search error:', error);
    return NextResponse.json({ error: 'Semantic search failed' }, { status: 500 });
  }
}
