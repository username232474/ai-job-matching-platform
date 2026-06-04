import { neon } from '@neondatabase/serverless';

const sql = neon(process.env.DATABASE_URL!);

/**
 * Compute a behavioral boost score (0–1) for a given user/job pair.
 *
 * Signals used:
 *  - saved_jobs: user has saved this job (+0.6 boost)
 *  - applications: user has already applied (+0.4 boost, capped)
 *
 * Returns 0 when userId is null/undefined (anonymous users).
 */
export async function getBehavioralScore(
  userId: string | null | undefined,
  jobId: string
): Promise<number> {
  if (!userId) return 0;

  try {
    const [savedRows, appliedRows] = await Promise.all([
      sql`
        SELECT id FROM saved_jobs
        WHERE "jobSeekerId" = ${userId} AND "jobId" = ${jobId}
        LIMIT 1
      `,
      sql`
        SELECT id FROM applications
        WHERE "jobSeekerId" = ${userId} AND "jobId" = ${jobId}
        LIMIT 1
      `,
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
