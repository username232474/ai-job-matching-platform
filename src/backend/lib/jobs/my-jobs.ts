import { neon } from '@neondatabase/serverless';
import type { AuthUser } from '@backend/lib/auth/get-user';
import { getOrCreateEmployerProfileId } from '@backend/lib/jobs/employer';

const sql = neon(process.env.DATABASE_URL!);

export async function getEmployerJobsWithStats(user: AuthUser): Promise<{
  jobs: Record<string, unknown>[];
  stats: {
    totalJobs: number;
    activeJobs: number;
    totalApplications: number;
  };
}> {
  const employerId = await getOrCreateEmployerProfileId(user.id, user.name);

  const jobs = await sql`
    SELECT
      j.*,
      COUNT(a.id)::int as applicant_count
    FROM jobs j
    LEFT JOIN applications a ON a."jobId" = j.id
    WHERE j."employerId" = ${employerId}
    GROUP BY j.id
    ORDER BY j."createdAt" DESC
  `;

  const totalJobs = jobs.length;
  const activeJobs = jobs.filter((j) => j.isActive === true).length;
  const totalApplications = jobs.reduce((sum, j) => sum + Number(j.applicant_count ?? 0), 0);

  return {
    jobs: jobs as Record<string, unknown>[],
    stats: { totalJobs, activeJobs, totalApplications },
  };
}
