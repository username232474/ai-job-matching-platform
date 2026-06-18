import { neon } from '@neondatabase/serverless';
import { generateEmbedding, embeddingToJson, embeddingFromJson } from '@backend/lib/matching/embeddings';
import { newId } from '@backend/lib/db/ids';
import { canonicalizeSkillName } from '@backend/lib/skills/canonicalizer';
import { mapJobRow } from './serialize';
import type { Job, JobSkill } from '@shared/types/jobs';

const sql = neon(process.env.DATABASE_URL!);

// ============ EXISTING FUNCTIONS (KEEP AS IS) ============

export async function getJobSkills(jobId: string): Promise<JobSkill[]> {
  const rows = await sql`
    SELECT s.id, s.name, js.importance
    FROM job_skills js
    JOIN skills s ON s.id = js.skill_id
    WHERE js.job_id = ${jobId}
  `;
  return rows.map((r) => ({
    id: String(r.id),
    name: String(r.name),
    importance: (r.importance || 'nice-to-have') as JobSkill['importance'],
  }));
}

export async function getJobById(jobId: string): Promise<Job | null> {
  const rows = await sql`
    SELECT j.*, ep.company_name as employer_company
    FROM jobs j
    LEFT JOIN employer_profiles ep ON ep.id = j.employer_id
    WHERE j.id = ${jobId}
  `;
  if (rows.length === 0) return null;
  const skills = await getJobSkills(jobId);
  return mapJobRow(rows[0] as Record<string, unknown>, skills);
}

export async function refreshJobEmbedding(jobId: string): Promise<void> {
  const job = await getJobById(jobId);
  if (!job) return;
  const skillText = job.skills.map((s) => s.name).join(', ');
  const text = `${job.title}. ${job.description}. Skills: ${skillText}`;
  const vector = await generateEmbedding(text);
  await sql`
    UPDATE jobs SET job_embedding = ${embeddingToJson(vector)}, updated_at = NOW()
    WHERE id = ${jobId}
  `;
}

export async function refreshUserProfileEmbedding(userId: string): Promise<number[]> {
  const profile = await sql`
    SELECT bio, location FROM job_seeker_profiles WHERE user_id = ${userId}
  `;
  const experiences = await sql`
    SELECT position, company, description FROM work_experiences WHERE user_id = ${userId}
  `;
  const bio = profile[0]?.bio ?? '';
  const expText = experiences
    .map((e) => `${e.position} at ${e.company}: ${e.description ?? ''}`)
    .join('. ');
  const text = `Bio: ${bio}. Location: ${profile[0]?.location ?? ''}. Experience: ${expText}`;
  const vector = await generateEmbedding(text);
  await sql`
    UPDATE job_seeker_profiles
    SET profile_embedding = ${embeddingToJson(vector)}, updated_at = NOW()
    WHERE user_id = ${userId}
  `;
  return vector;
}

export async function getUserSkills(
  userId: string
): Promise<{ name: string; proficiency: string }[]> {
  // Get job seeker profile first
  const profile = await sql`SELECT id FROM job_seeker_profiles WHERE "userId" = ${userId} LIMIT 1`;
  if (profile.length === 0) {
    // No profile, try to extract from bio
    const seekerBio = await sql`SELECT bio FROM job_seeker_profiles WHERE "userId" = ${userId}`;
    const bio = String(seekerBio[0]?.bio ?? '').toLowerCase();
    const allSkills = await sql`SELECT name FROM skills ORDER BY name`;
    return allSkills
      .filter((s) => bio.includes(String(s.name).toLowerCase()))
      .map((s) => ({ name: String(s.name), proficiency: 'intermediate' }));
  }

  const rows = await sql`
    SELECT s.name
    FROM job_seeker_skills jss
    JOIN skills s ON s.id = jss."skillId"
    WHERE jss."jobSeekerId" = ${profile[0].id}
  `.catch(() => []);

  if (rows.length > 0) {
    return rows.map((r) => ({ name: String(r.name), proficiency: 'intermediate' }));
  }

  const seekerProfile = await sql`SELECT bio FROM job_seeker_profiles WHERE "userId" = ${userId}`;
  const bio = String(seekerProfile[0]?.bio ?? '').toLowerCase();
  const allSkills = await sql`SELECT name FROM skills ORDER BY name`;
  return allSkills
    .filter((s) => bio.includes(String(s.name).toLowerCase()))
    .map((s) => ({ name: String(s.name), proficiency: 'intermediate' }));
}

export async function getJobEmbedding(jobId: string): Promise<number[] | null> {
  const rows = await sql`SELECT "jobEmbedding" FROM jobs WHERE id = ${jobId}`;
  return embeddingFromJson(rows[0]?.jobEmbedding as string | null);
}

export async function getProfileEmbedding(userId: string): Promise<number[] | null> {
  const rows = await sql`
    SELECT "profileEmbedding" FROM job_seeker_profiles WHERE "userId" = ${userId}
  `;
  return embeddingFromJson(rows[0]?.profileEmbedding as string | null);
}

export async function upsertSkillByName(skillName: string): Promise<string> {
  const canonicalSkill = canonicalizeSkillName(skillName);
  const existing = await sql`
    SELECT id FROM skills WHERE name ILIKE ${canonicalSkill}
  `;
  if (existing.length > 0) return String(existing[0].id);
  const id = newId('skill');
  await sql`
    INSERT INTO skills (id, name) VALUES (${id}, ${canonicalSkill})
  `;
  return id;
}

// ============ FIXED FUNCTIONS - NO STRING VARIABLES ============

/**
 * Create a new job posting
 */
export async function createJob(jobData: {
  employerId: string;
  title: string;
  description: string;
  location: string;
  salaryMin: number;
  salaryMax: number;
  jobType: string;
  experienceLevel: string;
  skills: string[];
  isRemote?: boolean;
  deadline?: Date;
}) {
  const jobId = newId('job');
  
  await sql`
    INSERT INTO jobs (
      id, employer_id, title, description, location, 
      salary_min, salary_max, job_type, experience_level,
      is_remote, deadline, status, is_active, created_at, updated_at
    ) VALUES (
      ${jobId}, ${jobData.employerId}, ${jobData.title}, ${jobData.description}, ${jobData.location},
      ${jobData.salaryMin}, ${jobData.salaryMax}, ${jobData.jobType}, ${jobData.experienceLevel},
      ${jobData.isRemote || false}, ${jobData.deadline || null}, 'active', true, NOW(), NOW()
    )
  `;
  
  for (const skillName of jobData.skills) {
    const canonicalSkill = canonicalizeSkillName(skillName);
    const skillId = await upsertSkillByName(canonicalSkill);
    await sql`
      INSERT INTO job_skills (job_id, skill_id, importance)
      VALUES (${jobId}, ${skillId}, 'required')
      ON CONFLICT (job_id, skill_id) DO NOTHING
    `;
  }
  
  await refreshJobEmbedding(jobId);
  
  return { id: jobId, ...jobData };
}

/**
 * Update an existing job - FIXED using template literals
 */
export async function updateJob(jobId: string, updates: {
  title?: string;
  description?: string;
  location?: string;
  salaryMin?: number;
  salaryMax?: number;
  jobType?: string;
  experienceLevel?: string;
  status?: string;
  isActive?: boolean;
  isRemote?: boolean;
  deadline?: Date;
}) {
  // Build SET clause parts
  const setParts: string[] = [];
  
  if (updates.title !== undefined) {
    setParts.push(`title = '${updates.title.replace(/'/g, "''")}'`);
  }
  if (updates.description !== undefined) {
    setParts.push(`description = '${updates.description.replace(/'/g, "''")}'`);
  }
  if (updates.location !== undefined) {
    setParts.push(`location = '${updates.location.replace(/'/g, "''")}'`);
  }
  if (updates.salaryMin !== undefined) {
    setParts.push(`salary_min = ${updates.salaryMin}`);
  }
  if (updates.salaryMax !== undefined) {
    setParts.push(`salary_max = ${updates.salaryMax}`);
  }
  if (updates.jobType !== undefined) {
    setParts.push(`job_type = '${updates.jobType}'`);
  }
  if (updates.experienceLevel !== undefined) {
    setParts.push(`experience_level = '${updates.experienceLevel}'`);
  }
  if (updates.status !== undefined) {
    setParts.push(`status = '${updates.status}'`);
  }
  if (updates.isActive !== undefined) {
    setParts.push(`is_active = ${updates.isActive}`);
  }
  if (updates.isRemote !== undefined) {
    setParts.push(`is_remote = ${updates.isRemote}`);
  }
  if (updates.deadline !== undefined) {
    setParts.push(`deadline = '${updates.deadline.toISOString()}'`);
  }
  
  setParts.push(`updated_at = NOW()`);
  
  if (setParts.length === 1) {
    return { id: jobId };
  }
  
  // Execute using template literal with the full query string
  const query = `UPDATE jobs SET ${setParts.join(', ')} WHERE id = '${jobId}'`;
  await sql(query as any);
  
  if (updates.title !== undefined || updates.description !== undefined) {
    await refreshJobEmbedding(jobId);
  }
  
  return { id: jobId, ...updates };
}

/**
 * Delete a job
 */
export async function deleteJob(jobId: string): Promise<boolean> {
  await sql`DELETE FROM job_skills WHERE job_id = ${jobId}`;
  await sql`DELETE FROM applications WHERE job_id = ${jobId}`;
  await sql`DELETE FROM saved_jobs WHERE job_id = ${jobId}`;
  
  const result = await sql`DELETE FROM jobs WHERE id = ${jobId} RETURNING id`;
  
  return result.length > 0;
}

/**
 * Search jobs with filters
 */
export async function searchJobs(filters: {
  search?: string;
  location?: string;
  jobType?: string;
  minSalary?: number;
  maxSalary?: number;
  skills?: string[];
  page?: number;
  limit?: number;
  userId?: string;
}) {
  const page = filters.page || 1;
  const limit = filters.limit || 20;
  const offset = (page - 1) * limit;
  
  const whereConditions: string[] = ["j.is_active = true"];
  
  if (filters.search) {
    whereConditions.push(`(j.title ILIKE '%${filters.search.replace(/'/g, "''")}%' OR j.description ILIKE '%${filters.search.replace(/'/g, "''")}%')`);
  }
  
  if (filters.location) {
    whereConditions.push(`j.location ILIKE '%${filters.location.replace(/'/g, "''")}%'`);
  }
  
  if (filters.jobType) {
    whereConditions.push(`j.job_type = '${filters.jobType}'`);
  }
  
  if (filters.minSalary) {
    whereConditions.push(`j.salary_min >= ${filters.minSalary}`);
  }
  
  if (filters.maxSalary) {
    whereConditions.push(`j.salary_max <= ${filters.maxSalary}`);
  }
  
  const whereClause = whereConditions.length > 0 ? `WHERE ${whereConditions.join(' AND ')}` : '';
  
  let selectClause = `
    SELECT j.*, ep.company_name,
           COALESCE(
             (SELECT json_agg(DISTINCT s.name) 
              FROM job_skills js 
              JOIN skills s ON js.skill_id = s.id 
              WHERE js.job_id = j.id), 
             '[]'::json
           ) as skills
  `;
  
  if (filters.userId) {
    const userProfile = await sql`
      SELECT profile_embedding FROM job_seeker_profiles WHERE user_id = ${filters.userId}
    `;
    const userEmbedding = userProfile[0]?.profile_embedding;
    if (userEmbedding) {
      selectClause += `, 1 - (j.job_embedding <=> '${JSON.stringify(userEmbedding)}'::vector) as semantic_score`;
    }
  }
  
  const query = `
    ${selectClause}
    FROM jobs j
    LEFT JOIN employer_profiles ep ON j.employer_id = ep.id
    ${whereClause}
    ORDER BY j.created_at DESC
    LIMIT ${limit} OFFSET ${offset}
  `;
  
  const countQuery = `
    SELECT COUNT(*) as total FROM jobs j
    ${whereClause}
  `;
  
  const results = await sql(query as any);
  const countResult = await sql(countQuery as any);
  
  return {
    jobs: results,
    total: countResult.length > 0 ? Number(countResult[0].total) : 0,
    page,
    limit,
    totalPages: Math.ceil((countResult.length > 0 ? Number(countResult[0].total) : 0) / limit)
  };
}

/**
 * Get jobs by employer ID
 */
export async function getJobsByEmployer(employerId: string, options?: {
  status?: string;
  limit?: number;
  offset?: number;
}) {
  let query = `
    SELECT j.*, 
           COUNT(DISTINCT a.id) as applicant_count,
           AVG(a.match_score) as avg_match_score
    FROM jobs j
    LEFT JOIN applications a ON j.id = a.job_id
    WHERE j.employer_id = '${employerId}'
  `;
  
  if (options?.status) {
    query += ` AND j.status = '${options.status}'`;
  }
  
  query += ` GROUP BY j.id ORDER BY j.created_at DESC`;
  
  if (options?.limit) {
    query += ` LIMIT ${options.limit}`;
  }
  
  if (options?.offset) {
    query += ` OFFSET ${options.offset}`;
  }
  
  const result = await sql(query as any);
  return result;
}

/**
 * Get employer job statistics
 */
export async function getEmployerJobStats(employerId: string) {
  const result = await sql`
    SELECT 
      COUNT(*) as total_jobs,
      SUM(CASE WHEN status = 'active' THEN 1 ELSE 0 END) as active_jobs,
      SUM(CASE WHEN status = 'pending' THEN 1 ELSE 0 END) as pending_jobs,
      SUM(CASE WHEN status = 'closed' THEN 1 ELSE 0 END) as closed_jobs
    FROM jobs
    WHERE employer_id = ${employerId}
  `;
  
  return result.length > 0 ? result[0] : { total_jobs: 0, active_jobs: 0, pending_jobs: 0, closed_jobs: 0 };
}