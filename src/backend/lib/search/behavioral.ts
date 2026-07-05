import { sql } from '@backend/lib/db/client';

/**
 * Compute a behavioral boost score (0–1) for a given user/job pair.
 * DB schema:
 *   saved_jobs:   "userId", "jobId"
 *   applications: "jobSeekerId", "jobId"  (NOT "userId")
 */
export async function getBehavioralScore(
  userId: string | null | undefined,
  jobId: string
): Promise<number> {
  if (!userId) return 0;
  try {
    const [savedRows, appliedRows] = await Promise.all([
      sql`SELECT id FROM saved_jobs   WHERE "userId"  = ${userId} AND "jobId" = ${jobId} LIMIT 1`,
      sql`SELECT id FROM applications WHERE "jobSeekerId" = ${userId} AND "jobId" = ${jobId} LIMIT 1`,
    ]);
    let score = 0;
    if (savedRows.length > 0)   score += 0.6;
    if (appliedRows.length > 0) score += 0.4;
    return Math.min(1, score);
  } catch (err) {
    console.warn('getBehavioralScore failed:', err);
    return 0;
  }
}
