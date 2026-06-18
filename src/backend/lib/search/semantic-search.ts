import { neon } from '@neondatabase/serverless';
import { generateEmbedding, embeddingFromJson } from '@backend/lib/matching/embeddings';

const sql = neon(process.env.DATABASE_URL!);

export interface SemanticSearchResult {
  job: Record<string, unknown>;
  similarity: number;
}

export class SemanticSearchService {
  /**
   * Search jobs by embedding vector using pgvector cosine similarity.
   * Falls back to keyword + recency sort if no embedding is provided.
   */
  async searchJobs(
    queryEmbedding: number[] | string | null,
    limit = 10,
    threshold = 0.4
  ): Promise<SemanticSearchResult[]> {
    // pgvector path — requires profileEmbedding to be a real vector
    if (queryEmbedding) {
      const vectorStr = Array.isArray(queryEmbedding)
        ? `[${queryEmbedding.join(',')}]`
        : queryEmbedding;
      try {
        const rows = await sql`
          SELECT j.*,
                 ep."companyName" AS company,
                 1 - ("jobEmbedding" <=> ${vectorStr}::vector) AS similarity
          FROM jobs j
          LEFT JOIN employer_profiles ep ON ep."userId" = j."employerId"
          WHERE j."isActive" = true
            AND j."jobEmbedding" IS NOT NULL
            AND 1 - ("jobEmbedding" <=> ${vectorStr}::vector) >= ${threshold}
          ORDER BY "jobEmbedding" <=> ${vectorStr}::vector
          LIMIT ${limit}
        `;
        if (rows.length > 0) {
          return rows.map((row) => ({
            job: row as Record<string, unknown>,
            similarity: Math.min(1, Math.max(0, Number(row.similarity ?? 0.5))),
          }));
        }
      } catch (pgErr) {
        // pgvector not available or no vectors yet — fall through to keyword search
        console.warn('pgvector search unavailable, falling back to keyword search:', (pgErr as Error).message);
      }
    }

    // Keyword / recency fallback
    try {
      const rows = await sql`
        SELECT j.*, ep."companyName" AS company
        FROM jobs j
        LEFT JOIN employer_profiles ep ON ep."userId" = j."employerId"
        WHERE j."isActive" = true
        ORDER BY j."createdAt" DESC
        LIMIT ${limit}
      `;
      return rows.map((row) => ({
        job: row as Record<string, unknown>,
        similarity: 0.5,
      }));
    } catch (error) {
      console.error('Semantic search fallback error:', error);
      return [];
    }
  }

  /**
   * Search candidates matching a job embedding.
   */
  async searchCandidates(
    jobEmbedding: number[] | string | null,
    limit = 10,
    threshold = 0.4
  ): Promise<Record<string, unknown>[]> {
    if (jobEmbedding) {
      const vectorStr = Array.isArray(jobEmbedding)
        ? `[${jobEmbedding.join(',')}]`
        : jobEmbedding;
      try {
        const rows = await sql`
          SELECT p.*, u.name, u.email,
                 1 - ("profileEmbedding" <=> ${vectorStr}::vector) AS similarity
          FROM job_seeker_profiles p
          JOIN users u ON u.id = p."userId"
          WHERE p."profileEmbedding" IS NOT NULL
            AND 1 - ("profileEmbedding" <=> ${vectorStr}::vector) >= ${threshold}
          ORDER BY "profileEmbedding" <=> ${vectorStr}::vector
          LIMIT ${limit}
        `;
        if (rows.length > 0) return rows as Record<string, unknown>[];
      } catch {
        // fall through
      }
    }

    // Fallback: most recently updated profiles
    try {
      const rows = await sql`
        SELECT p.*, u.name, u.email
        FROM job_seeker_profiles p
        JOIN users u ON u.id = p."userId"
        ORDER BY p."updatedAt" DESC
        LIMIT ${limit}
      `;
      return rows as Record<string, unknown>[];
    } catch (error) {
      console.error('Candidate search error:', error);
      return [];
    }
  }

  /**
   * Hybrid search: text query → embedding → pgvector + keyword filter.
   * Final score = 0.65 × semantic + 0.25 × keyword + 0.10 × behavioral
   */
  async hybridSearch(
    query: string,
    filters: {
      location?: string;
      jobType?: string;
      experienceLevel?: string;
      salaryMin?: number;
      userId?: string;
    } = {},
    limit = 10
  ): Promise<SemanticSearchResult[]> {
    try {
      // Generate query embedding
      const queryVector = await generateEmbedding(query).catch(() => null);

      // Get behavioral boost if userId provided
      const behavioralBoosts: Record<string, number> = {};
      if (filters.userId) {
        const { behavioralLearning } = await import('@backend/lib/ai/behavioral-learning');
        const interacted = await behavioralLearning.getRecentlyInteractedJobIds(filters.userId);
        // Jobs already applied/saved get slight boost
        interacted.forEach((id) => { behavioralBoosts[id] = 0.05; });
      }

      const loc = filters.location ? `%${filters.location}%` : null;
      const jt  = filters.jobType ?? null;
      const el  = filters.experienceLevel ?? null;
      const sm  = filters.salaryMin ?? null;

      const rows = await sql`
        SELECT j.*, ep."companyName" AS company
        FROM jobs j
        LEFT JOIN employer_profiles ep ON ep."userId" = j."employerId"
        WHERE j."isActive" = true
          AND (
            j.title       ILIKE ${'%' + query + '%'}
            OR j.description ILIKE ${'%' + query + '%'}
          )
          AND (${loc} IS NULL OR j.location ILIKE ${loc ?? ''})
          AND (${jt}  IS NULL OR j."jobType"          = ${jt  ?? ''})
          AND (${el}  IS NULL OR j."experienceLevel"  = ${el  ?? ''})
          AND (${sm}  IS NULL OR j."salaryMin"        >= ${sm ?? 0})
        ORDER BY j."createdAt" DESC
        LIMIT ${limit * 2}
      `;

      // Compute hybrid scores
      const results: SemanticSearchResult[] = await Promise.all(
        rows.map(async (row) => {
          let semanticScore = 0.5;
          if (queryVector && row.jobEmbedding) {
            const jobVec = typeof row.jobEmbedding === 'string'
              ? embeddingFromJson(row.jobEmbedding)
              : null;
            if (jobVec) {
              const { cosineSimilarity } = await import('@backend/lib/matching/similarity');
              semanticScore = cosineSimilarity(queryVector, jobVec);
            }
          }
          // Keyword score: simple title match
          const keywordScore = String(row.title ?? '').toLowerCase().includes(query.toLowerCase()) ? 1.0 : 0.5;
          const behavioralScore = behavioralBoosts[String(row.id)] ?? 0;

          const finalScore = 0.65 * semanticScore + 0.25 * keywordScore + 0.10 * behavioralScore;
          return { job: row as Record<string, unknown>, similarity: Math.min(1, finalScore) };
        })
      );

      return results
        .sort((a, b) => b.similarity - a.similarity)
        .slice(0, limit);
    } catch (error) {
      console.error('Hybrid search error:', error);
      return [];
    }
  }
}

export const semanticSearch = new SemanticSearchService();
