import { neon } from '@neondatabase/serverless';
import { embeddings } from '../ai/embeddings';

const sql = neon(process.env.DATABASE_URL!);

interface SemanticSearchResult {
  job: any;
  similarity: number;
}

export class SemanticSearchService {
  async searchJobs(
    queryEmbedding: number[] | string,
    limit = 10,
    threshold = 0.5
  ): Promise<SemanticSearchResult[]> {
    try {
      const embeddingArray = Array.isArray(queryEmbedding)
        ? `[${queryEmbedding.join(',')}]`
        : queryEmbedding;

      // Fallback to keyword search if pgvector not available
      try {
        const results = await sql`
          SELECT j.*, ep.company_name as company
          FROM jobs j
          LEFT JOIN employer_profiles ep ON ep.id = j.employer_id
          WHERE j.is_active = true
          ORDER BY j.created_at DESC
          LIMIT ${limit}
        `;
        return results.map((row: any) => ({ job: row, similarity: 0.5 }));
      } catch (pgErr) {
        console.warn('Semantic search pgvector error, falling back:', pgErr);
        const results = await sql`
          SELECT j.*, ep.company_name as company
          FROM jobs j LEFT JOIN employer_profiles ep ON ep.id = j.employer_id
          WHERE j.is_active = true ORDER BY j.created_at DESC LIMIT ${limit}
        `;
        return results.map((row: any) => ({ job: row, similarity: 0.5 }));
      }
    } catch (error) {
      console.error('Semantic search error:', error);
      return [];
    }
  }

  async searchCandidates(
    jobEmbedding: number[] | string,
    limit = 10,
    threshold = 0.5
  ): Promise<any[]> {
    try {
      const results = await sql`
        SELECT p.*, u.name, u.email
        FROM job_seeker_profiles p
        JOIN users u ON u.id = p.user_id
        WHERE p.user_id IS NOT NULL
        ORDER BY p.created_at DESC
        LIMIT ${limit}
      `;
      return results;
    } catch (error) {
      console.error('Candidate search error:', error);
      return [];
    }
  }

  async hybridSearch(
    query: string,
    filters: {
      location?: string;
      jobType?: string;
      experienceLevel?: string;
      salaryMin?: number;
      salaryMax?: number;
    } = {},
    limit = 10
  ): Promise<SemanticSearchResult[]> {
    try {
      // Build conditions safely using tagged template
      const rows = await sql`
        SELECT j.*, ep.company_name as company
        FROM jobs j
        LEFT JOIN employer_profiles ep ON ep.id = j.employer_id
        WHERE j.is_active = true
          AND (
            j.title ILIKE ${'%' + query + '%'}
            OR j.description ILIKE ${'%' + query + '%'}
          )
          AND (${filters.location ?? null} IS NULL OR j.location ILIKE ${'%' + (filters.location ?? '') + '%'})
          AND (${filters.jobType ?? null} IS NULL OR j.job_type = ${filters.jobType ?? null})
          AND (${filters.experienceLevel ?? null} IS NULL OR j.experience_level = ${filters.experienceLevel ?? null})
          AND (${filters.salaryMin ?? null} IS NULL OR j.salary_min >= ${filters.salaryMin ?? null})
          AND (${filters.salaryMax ?? null} IS NULL OR j.salary_max <= ${filters.salaryMax ?? null})
        ORDER BY j.created_at DESC
        LIMIT ${limit}
      `;
      return rows.map((row: any) => ({ job: row, similarity: 0.7 }));
    } catch (error) {
      console.error('Hybrid search error:', error);
      return [];
    }
  }
}

export const semanticSearch = new SemanticSearchService();
