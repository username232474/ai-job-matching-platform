import { neon } from '@neondatabase/serverless';

const sql = neon(process.env.DATABASE_URL!);

/**
 * Check if an employer owns a specific job
 */
export async function verifyEmployerOwnsJob(jobId: number, employerId: number): Promise<boolean> {
  const result = await sql`
    SELECT id FROM jobs 
    WHERE id = ${jobId} AND employer_id = ${employerId}
  `;
  return result.length > 0;
}

/**
 * Check if user has access to a job (employer owns it OR user is admin)
 */
export async function checkJobAccess(jobId: number, userId: number, userRole: string): Promise<boolean> {
  // Admin has access to everything
  if (userRole === 'admin') return true;
  
  // Only employers can own jobs
  if (userRole !== 'employer') return false;
  
  // Check if employer owns this job
  return await verifyEmployerOwnsJob(jobId, userId);
}

/**
 * Get job details only if user has access
 */
export async function getJobIfAccessible(jobId: number, userId: number, userRole: string) {
  const hasAccess = await checkJobAccess(jobId, userId, userRole);
  if (!hasAccess) return null;
  
  const result = await sql`
    SELECT j.*, 
           ep.company_name,
           u.email as employer_email
    FROM jobs j
    LEFT JOIN employer_profiles ep ON j.employer_id = ep.id
    LEFT JOIN users u ON ep.user_id = u.id
    WHERE j.id = ${jobId}
  `;
  
  return result.length > 0 ? result[0] : null;
}

/**
 * Get employer ID from job ID
 */
export async function getEmployerIdFromJob(jobId: number): Promise<number | null> {
  const result = await sql`
    SELECT employer_id FROM jobs WHERE id = ${jobId}
  `;
  return result.length > 0 ? result[0].employer_id : null;
}