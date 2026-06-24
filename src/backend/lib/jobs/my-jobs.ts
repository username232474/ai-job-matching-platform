import { neon } from '@neondatabase/serverless';

const sql = neon(process.env.DATABASE_URL!);

/**
 * Get all jobs for an employer profile, with applicant counts.
 * @param employerProfileId — employer_profiles.id (NOT users.id)
 */
export async function getMyJobs(employerProfileId: string) {
  const jobs = await sql`
    SELECT j.*, COUNT(a.id)::int AS applicant_count
    FROM jobs j
    LEFT JOIN applications a ON a."jobId" = j.id
    WHERE j."employerId" = ${employerProfileId}
    GROUP BY j.id
    ORDER BY j."createdAt" DESC
  `;

  const totalJobs = jobs.length;
  const activeJobs = jobs.filter((j) => j.isActive === true).length;
  const totalApplications = jobs.reduce(
    (sum, j) => sum + Number(j.applicant_count ?? 0),
    0
  );

  return { jobs, totalJobs, activeJobs, totalApplications };
}
