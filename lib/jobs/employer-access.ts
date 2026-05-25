import { neon } from '@neondatabase/serverless';
import type { AuthUser } from '@/lib/auth/get-user';

const sql = neon(process.env.DATABASE_URL!);

/** Returns true if user is admin or owns the job via employer_profiles. */
export async function employerCanManageJob(
  user: AuthUser,
  jobId: string
): Promise<boolean> {
  if (user.role.toUpperCase().includes('ADMIN')) return true;

  const jobRows = await sql`
    SELECT "employerId" FROM jobs WHERE id = ${jobId}
  `;
  if (jobRows.length === 0) return false;

  const empRows = await sql`
    SELECT id FROM employer_profiles WHERE "userId" = ${user.id}
  `;
  if (empRows.length === 0) return false;

  return String(empRows[0].id) === String(jobRows[0].employerId);
}
