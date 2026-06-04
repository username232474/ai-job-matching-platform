/**
 * pgvector native SQL similarity queries.
 * Requires: CREATE EXTENSION IF NOT EXISTS vector;
 * job_embedding / profile_embedding are stored as text JSON arrays.
 */

import { neon } from '@neondatabase/serverless';

const sql = neon(process.env.DATABASE_URL!);

export async function findSimilarJobs(
  profileEmbedding: number[],
  limit: number,
  offset: number
): Promise<{ id: string; similarity: number }[]> {
  const vectorLiteral = `[${profileEmbedding.join(',')}]`;
  try {
    const rows = await sql`
      SELECT id,
        1 - (job_embedding::vector <=> ${vectorLiteral}::vector) AS similarity
      FROM jobs
      WHERE is_active = true AND job_embedding IS NOT NULL
      ORDER BY job_embedding::vector <=> ${vectorLiteral}::vector
      LIMIT ${limit} OFFSET ${offset}
    `;
    return rows.map((r) => ({ id: String(r.id), similarity: Number(r.similarity) }));
  } catch {
    return [];
  }
}

export async function getVectorMatchScore(
  profileEmbedding: number[],
  jobEmbedding: number[]
): Promise<number> {
  const p = `[${profileEmbedding.join(',')}]`;
  const j = `[${jobEmbedding.join(',')}]`;
  try {
    const rows = await sql`
      SELECT 1 - (${p}::vector <=> ${j}::vector) AS similarity
    `;
    return Math.min(1, Math.max(0, Number(rows[0]?.similarity ?? 0)));
  } catch {
    return 0;
  }
}
