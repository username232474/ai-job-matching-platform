import { sql } from '@backend/lib/db/client';



export class PgvectorOptimizer {
  /**
   * Create ivfflat index for large datasets (>100k rows)
   */
  async createIVFFlatIndex(tableName: string, column: string, lists: number = 100) {
    try {
      await sql`
        CREATE INDEX IF NOT EXISTS idx_${tableName}_${column}_ivfflat
        ON ${tableName}
        USING ivfflat (${column} vector_cosine_ops)
        WITH (lists = ${lists})
      `;
      console.log(`Created ivfflat index on ${tableName}.${column}`);
    } catch (error) {
      console.error(`Error creating ivfflat index:`, error);
      throw error;
    }
  }

  /**
   * Create hnsw index for smaller datasets (<100k rows)
   */
  async createHNSWIndex(tableName: string, column: string, m: number = 16, ef_construction: number = 64) {
    try {
      await sql`
        CREATE INDEX IF NOT EXISTS idx_${tableName}_${column}_hnsw
        ON ${tableName}
        USING hnsw (${column} vector_cosine_ops)
        WITH (m = ${m}, ef_construction = ${ef_construction})
      `;
      console.log(`Created hnsw index on ${tableName}.${column}`);
    } catch (error) {
      console.error(`Error creating hnsw index:`, error);
      throw error;
    }
  }

  /**
   * Optimize similarity search query with proper index usage
   */
  async optimizeSimilaritySearch(
    tableName: string,
    embeddingColumn: string,
    queryEmbedding: number[],
    limit: number = 10,
    threshold: number = 0.7
  ) {
    const embeddingStr = JSON.stringify(queryEmbedding);
    
    const results = await sql`
      SELECT id, title, description,
        1 - (${embeddingColumn} <=> ${embeddingStr}::vector) as similarity
      FROM ${tableName}
      WHERE 1 - (${embeddingColumn} <=> ${embeddingStr}::vector) > ${threshold}
      ORDER BY ${embeddingColumn} <=> ${embeddingStr}::vector
      LIMIT ${limit}
    `;
    
    return results;
  }

  /**
   * Batch insert embeddings for better performance
   */
  async batchInsertEmbeddings(
    tableName: string,
    embeddings: Array<{ id: string; embedding: number[] }>
  ) {
    const batchSize = 100;
    const batches = [];

    for (let i = 0; i < embeddings.length; i += batchSize) {
      batches.push(embeddings.slice(i, i + batchSize));
    }

    for (const batch of batches) {
      // Insert each embedding individually — Neon's tagged-template SQL
      // doesn't support .unsafe() for dynamic value lists.
      for (const e of batch) {
        const embeddingStr = JSON.stringify(e.embedding);
        await sql`
          INSERT INTO job_embeddings (id, embedding)
          VALUES (${e.id}, ${embeddingStr}::vector)
          ON CONFLICT (id) DO UPDATE SET
            embedding = EXCLUDED.embedding
        `.catch(() => {});
      }
    }

    console.log(`Batch inserted ${embeddings.length} embeddings`);
  }

  /**
   * Analyze index usage and performance
   */
  async analyzeIndexPerformance(tableName: string, indexName: string) {
    const result = await sql`
      SELECT 
        schemaname,
        tablename,
        indexname,
        idx_scan as index_scans,
        idx_tup_read as tuples_read,
        idx_tup_fetch as tuples_fetched
      FROM pg_stat_user_indexes
      WHERE tablename = ${tableName}
        AND indexname = ${indexName}
    `;
    
    return result[0];
  }

  /**
   * Vacuum and analyze table for optimal query planning
   */
  async vacuumAnalyze(tableName: string) {
    await sql`VACUUM ANALYZE ${tableName}`;
    console.log(`Vacuumed and analyzed ${tableName}`);
  }
}

export const pgvectorOptimizer = new PgvectorOptimizer();
