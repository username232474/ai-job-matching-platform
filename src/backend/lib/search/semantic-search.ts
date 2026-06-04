import { neon } from '@neondatabase/serverless';
import { embeddings } from '../ai/embeddings';

const sql = neon(process.env.DATABASE_URL!);

interface SemanticSearchResult {
  job: any;
  similarity: number;
}

export class SemanticSearchService {
  async searchJobs(
    queryEmbedding: number[],
    limit: number = 10,
    threshold: number = 0.5
  ): Promise<SemanticSearchResult[]> {
    try {
      const embeddingArray = `[${queryEmbedding.join(',')}]`;
      
      const results = await sql`
        SELECT 
          j.*,
          u.name as company,
          1 - (j."jobEmbedding" <=> ${embeddingArray}::vector) as similarity
        FROM jobs j
        LEFT JOIN users u ON j."employerId" = u.id
        WHERE j."isActive" = true
          AND j."jobEmbedding" IS NOT NULL
          AND (1 - (j."jobEmbedding" <=> ${embeddingArray}::vector)) > ${threshold}
        ORDER BY similarity DESC
        LIMIT ${limit}
      `;

      return results.map((row: any) => ({
        job: {
          id: row.id,
          title: row.title,
          description: row.description,
          location: row.location,
          salaryMin: row.salaryMin,
          salaryMax: row.salaryMax,
          jobType: row.jobType,
          experienceLevel: row.experienceLevel,
          company: row.company,
          createdAt: row.createdAt,
        },
        similarity: row.similarity,
      }));
    } catch (error) {
      console.error('Semantic search error:', error);
      throw error;
    }
  }

  async searchCandidates(
    jobEmbedding: number[],
    limit: number = 10,
    threshold: number = 0.5
  ): Promise<any[]> {
    try {
      const embeddingArray = `[${jobEmbedding.join(',')}]`;
      
      const results = await sql`
        SELECT 
          p.*,
          u.name,
          u.email,
          1 - (p."profileEmbedding" <=> ${embeddingArray}::vector) as similarity
        FROM job_seeker_profiles p
        LEFT JOIN users u ON p."userId" = u.id
        WHERE p."profileEmbedding" IS NOT NULL
          AND (1 - (p."profileEmbedding" <=> ${embeddingArray}::vector)) > ${threshold}
        ORDER BY similarity DESC
        LIMIT ${limit}
      `;

      return results;
    } catch (error) {
      console.error('Candidate search error:', error);
      throw error;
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
    limit: number = 10
  ): Promise<SemanticSearchResult[]> {
    try {
      // Generate embedding for semantic search
      const queryEmbedding = await embeddings.generate(query);
      
      // Build SQL query with filters
      let whereClause = 'WHERE j."isActive" = true AND j."jobEmbedding" IS NOT NULL';
      const params: any[] = [];
      
      if (filters.location) {
        whereClause += ` AND j.location ILIKE ${`%${filters.location}%`}`;
      }
      
      if (filters.jobType) {
        whereClause += ` AND j."jobType" = ${filters.jobType}`;
      }
      
      if (filters.experienceLevel) {
        whereClause += ` AND j."experienceLevel" = ${filters.experienceLevel}`;
      }
      
      if (filters.salaryMin) {
        whereClause += ` AND j."salaryMin" >= ${filters.salaryMin}`;
      }
      
      if (filters.salaryMax) {
        whereClause += ` AND j."salaryMax" <= ${filters.salaryMax}`;
      }

      const embeddingArray = `[${queryEmbedding.join(',')}]`;
      
      const results = await sql.query(`
        SELECT 
          j.*,
          u.name as company,
          1 - (j."jobEmbedding" <=> ${embeddingArray}::vector) as similarity
        FROM jobs j
        LEFT JOIN users u ON j."employerId" = u.id
        ${whereClause}
        ORDER BY similarity DESC
        LIMIT ${limit}
      `);

      return results.map((row: any) => ({
        job: {
          id: row.id,
          title: row.title,
          description: row.description,
          location: row.location,
          salaryMin: row.salaryMin,
          salaryMax: row.salaryMax,
          jobType: row.jobType,
          experienceLevel: row.experienceLevel,
          company: row.company,
          createdAt: row.createdAt,
        },
        similarity: row.similarity,
      }));
    } catch (error) {
      console.error('Hybrid search error:', error);
      throw error;
    }
  }
}

export const semanticSearch = new SemanticSearchService();
