import { neon } from '@neondatabase/serverless';

const sql = neon(process.env.DATABASE_URL!);

/**
 * Check that a job belongs to the given employer profile.
 * employerId here is employer_profiles.id (not users.id).
 */
export async function verifyEmployerJobAccess(
  jobId: string,
  employerProfileId: string
): Promise<boolean> {
  const result = await sql`
    SELECT id FROM jobs
    WHERE id = ${jobId} AND "employerId" = ${employerProfileId}
  `;
  return result.length > 0;
}

/** Get an employer profile ID from a user ID */
export async function getEmployerProfileId(userId: string): Promise<string | null> {
  const result = await sql`
    SELECT id FROM employer_profiles WHERE "userId" = ${userId} LIMIT 1
  `;
  return result[0]?.id ? String(result[0].id) : null;
}

/**
 * Get full job detail with company name — camelCase columns.
 */
export async function getJobWithEmployer(jobId: string) {
  const result = await sql`
    SELECT j.*,
           ep."companyName",
           u.email AS employer_email
    FROM jobs j
    LEFT JOIN employer_profiles ep ON j."employerId" = ep.id
    LEFT JOIN users u ON ep."userId" = u.id
    WHERE j.id = ${jobId}
  `;
  return result[0] ?? null;
}

export async function getEmployerIdFromJob(jobId: string): Promise<string | null> {
  const result = await sql`SELECT "employerId" FROM jobs WHERE id = ${jobId}`;
  return result.length > 0 ? String(result[0].employerId) : null;
}
