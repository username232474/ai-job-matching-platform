/**
 * pgvector native SQL similarity queries.
 *
 * Prerequisites:
 *   CREATE EXTENSION IF NOT EXISTS vector;
 *
 * The jobEmbedding column is stored as JSON text, so we cast it:
 *   "jobEmbedding"::vector
 *
 * The <=> operator computes cosine distance (0 = identical, 2 = opposite).
 * Similarity = 1 - distance.
 */

import { neon } from '@neondatabase/serverless';

const sql = neon(process.env.DATABASE_URL!);

/**
 * Find jobs ordered by vector similarity to the given profile embedding.
 * Uses pgvector <=> (cosine distance) operator.
 */
export async function findSimilarJobs(
  profileEmbedding: number[],
  limit: number,
  offset: number
): Promise<{ id: string; similarity: number }[]> {
  const vectorLiteral = `[${profileEmbedding.join(',')}]`;

  const rows = await sql`
    SELECT
      id,
      1 - ("jobEmbedding"::vector <=> ${vectorLiteral}::vector) AS similarity
    FROM jobs
    WHERE "isActive" = true
      AND "jobEmbedding" IS NOT NULL
    ORDER BY "jobEmbedding"::vector <=> ${vectorLiteral}::vector
    LIMIT ${limit}
    OFFSET ${offset}
  `;

  return rows.map((r) => ({
    id: String(r.id),
    similarity: Number(r.similarity),
  }));
}

/**
 * Compute cosine similarity between a profile embedding and a job embedding
 * using pgvector directly in the database.
 * Returns a value in [0, 1].
 */
export async function getVectorMatchScore(
  profileEmbedding: number[],
  jobEmbedding: number[]
): Promise<number> {
  const profileLiteral = `[${profileEmbedding.join(',')}]`;
  const jobLiteral = `[${jobEmbedding.join(',')}]`;

  const rows = await sql`
    SELECT 1 - (${profileLiteral}::vector <=> ${jobLiteral}::vector) AS similarity
  `;

  const sim = Number(rows[0]?.similarity ?? 0);
  return Math.min(1, Math.max(0, sim));
}
