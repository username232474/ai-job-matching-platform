/**
 * pgvector native SQL similarity queries.
 * Requires: CREATE EXTENSION IF NOT EXISTS vector;
 * Drizzle schema uses camelCase: "jobEmbedding", "profileEmbedding", "isActive", "employerId"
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
        1 - ("jobEmbedding" <=> ${vectorLiteral}::vector) AS similarity
      FROM jobs
      WHERE "isActive" = true AND "jobEmbedding" IS NOT NULL
      ORDER BY "jobEmbedding" <=> ${vectorLiteral}::vector
      LIMIT ${limit} OFFSET ${offset}
    `;
    return rows.map((r) => ({ id: String(r.id), similarity: Number(r.similarity) }));
  } catch {
    return [];
  }
}

export async function findSimilarCandidates(
  jobEmbedding: number[],
  limit: number,
  offset: number
): Promise<{ userId: string; similarity: number }[]> {
  const vectorLiteral = `[${jobEmbedding.join(',')}]`;
  try {
    const rows = await sql`
      SELECT "userId",
        1 - ("profileEmbedding" <=> ${vectorLiteral}::vector) AS similarity
      FROM job_seeker_profiles
      WHERE "profileEmbedding" IS NOT NULL
      ORDER BY "profileEmbedding" <=> ${vectorLiteral}::vector
      LIMIT ${limit} OFFSET ${offset}
    `;
    return rows.map((r) => ({ userId: String(r.userId), similarity: Number(r.similarity) }));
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
