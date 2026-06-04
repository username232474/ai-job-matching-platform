import { neon } from '@neondatabase/serverless';

const sql = neon(process.env.DATABASE_URL!);

/**
 * Compute a behavioral boost score (0–1) for a given user/job pair.
 * Signals: saved_jobs (+0.6), applications (+0.4)
 * Returns 0 for anonymous users.
 */
export async function getBehavioralScore(
  userId: string | null | undefined,
  jobId: string
): Promise<number> {
  if (!userId) return 0;
  try {
    const [savedRows, appliedRows] = await Promise.all([
      sql`SELECT id FROM saved_jobs WHERE user_id = ${userId} AND job_id = ${jobId} LIMIT 1`,
      sql`SELECT id FROM applications WHERE seeker_id = ${userId} AND job_id = ${jobId} LIMIT 1`,
    ]);
    let score = 0;
    if (savedRows.length > 0) score += 0.6;
    if (appliedRows.length > 0) score += 0.4;
    return Math.min(1, score);
  } catch (err) {
    console.warn('getBehavioralScore failed:', err);
    return 0;
  }
}
