import { sql } from '@backend/lib/db/client';
import { generateEmbedding, embeddingToJson, embeddingFromJson } from '@backend/lib/matching/embeddings';
import { cosineSimilarity, toMatchScore } from '@backend/lib/matching/similarity';
import { getBehavioralScore } from '@backend/lib/search/behavioral';
import { newId } from '@backend/lib/db/ids';
import { canonicalizeSkillName } from '@backend/lib/skills/canonicalizer';
import { getUserSkills as fetchUserSkillsFromDb } from '@backend/lib/skills/queries';
import { mapJobRow } from './serialize';
import type { Job, JobSkill } from '@shared/types/jobs';

// ── Job skills ────────────────────────────────────────────────────────────────

export async function getJobSkills(jobId: string): Promise<JobSkill[]> {
  // job_skills: job_id, skill_id (both integer references)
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

// ── Get job by ID ─────────────────────────────────────────────────────────────

export async function getJobById(jobId: string): Promise<Job | null> {
  // jobs: employer_id, is_active, created_at, updated_at (snake_case)
  const rows = await sql`
    SELECT j.*, ep.company_name AS employer_company
    FROM jobs j
    LEFT JOIN employer_profiles ep ON ep.id = j.employer_id
    WHERE j.id = ${jobId}
  `;
  if (rows.length === 0) return null;
  const skills = await getJobSkills(jobId);
  return mapJobRow(rows[0] as Record<string, unknown>, skills);
}

// ── Job embedding ─────────────────────────────────────────────────────────────

export async function refreshJobEmbedding(jobId: string): Promise<void> {
  const job = await getJobById(jobId);
  if (!job) return;
  const skillText = job.skills.map((s) => s.name).join(', ');
  const text = `${job.title}. ${job.description}. Skills: ${skillText}`;
  const vector = await generateEmbedding(text);
  // jobs.job_embedding column (snake_case)
  await sql`
    UPDATE jobs SET job_embedding = ${embeddingToJson(vector)}::vector, updated_at = NOW()
    WHERE id = ${jobId}
  `;
}

// ── Profile embedding ─────────────────────────────────────────────────────────

export async function refreshUserProfileEmbedding(userId: string): Promise<number[]> {
  const profile = await sql`
    SELECT bio, location FROM job_seeker_profiles WHERE user_id = ${userId}
  `;
  // work_experiences: user_id directly (no join needed)
  const experiences = await sql`
    SELECT position, company, description FROM work_experiences WHERE user_id = ${userId}
  `;

  const userSkillRows = await fetchUserSkillsFromDb(userId);
  const skillText = userSkillRows.length > 0
    ? 'Skills: ' + userSkillRows.map((s) => s.name).join(', ')
    : '';

  const bio = String(profile[0]?.bio ?? '');
  const expText = experiences
    .map((e) => `${e.position} at ${e.company}: ${e.description ?? ''}`)
    .join('. ');
  const text = `Bio: ${bio}. Location: ${String(profile[0]?.location ?? '')}. ${skillText}. Experience: ${expText}`;

  const vector = await generateEmbedding(text);
  await sql`
    UPDATE job_seeker_profiles
    SET profile_embedding = ${embeddingToJson(vector)}::vector, updated_at = NOW()
    WHERE user_id = ${userId}
  `;
  return vector;
}

// ── User skills ───────────────────────────────────────────────────────────────

export async function getUserSkills(
  userId: string
): Promise<{ name: string; proficiency: string }[]> {
  const rows = await fetchUserSkillsFromDb(userId);
  if (rows.length > 0) {
    return rows.map((r) => ({
      name: r.name,
      proficiency: r.proficiency ?? 'intermediate',
    }));
  }
  // Fallback: extract from bio text
  const seekerProfile = await sql`SELECT bio FROM job_seeker_profiles WHERE user_id = ${userId}`;
  const bio = String(seekerProfile[0]?.bio ?? '').toLowerCase();
  const allSkills = await sql`SELECT name FROM skills ORDER BY name`;
  return allSkills
    .filter((s) => bio.includes(String(s.name).toLowerCase()))
    .map((s) => ({ name: String(s.name), proficiency: 'intermediate' }));
}

// ── Embeddings getters ────────────────────────────────────────────────────────

export async function getJobEmbedding(jobId: string): Promise<number[] | null> {
  const rows = await sql`SELECT job_embedding FROM jobs WHERE id = ${jobId}`;
  return embeddingFromJson(rows[0]?.job_embedding as string | null);
}

export async function getProfileEmbedding(userId: string): Promise<number[] | null> {
  const rows = await sql`
    SELECT profile_embedding FROM job_seeker_profiles WHERE user_id = ${userId}
  `;
  return embeddingFromJson(rows[0]?.profile_embedding as string | null);
}

/** Returns true if user has explicitly marked themselves as having no experience */
export async function userHasNoExperience(userId: string): Promise<boolean> {
  const rows = await sql`SELECT has_no_experience FROM job_seeker_profiles WHERE user_id = ${userId} LIMIT 1`;
  return rows[0]?.has_no_experience === true;
}

// ── Match score ───────────────────────────────────────────────────────────────

export async function computeMatchScore(
  userId: string,
  jobId: string,
  opts: {
    profileEmbedding?: number[] | null;
    jobEmbeddingJson?: string | null;
    jobSkills?: { name: string }[];
    userSkills?: { name: string; proficiency: string }[];
    jobExperienceLevel?: string | null;
    noExperience?: boolean;
  } = {}
): Promise<number> {
  const profileEmb = opts.profileEmbedding ?? (await getProfileEmbedding(userId));
  const jobEmbJson = opts.jobEmbeddingJson
    ?? ((await sql`SELECT job_embedding FROM jobs WHERE id = ${jobId}`)[0]?.job_embedding as string | null);
  const jobEmb = jobEmbJson ? embeddingFromJson(jobEmbJson) : null;

  let semanticScore = 0;
  let usingEmbeddings = false;
  if (profileEmb && jobEmb) {
    semanticScore = cosineSimilarity(profileEmb, jobEmb);
    usingEmbeddings = true;
  }

  if (!usingEmbeddings) {
    const jobSkills  = opts.jobSkills  ?? (await getJobSkills(jobId));
    const userSkills = opts.userSkills ?? (await getUserSkills(userId));
    if (jobSkills.length > 0 && userSkills.length > 0) {
      const jn = jobSkills.map(s => s.name.toLowerCase());
      const un = userSkills.map(s => s.name.toLowerCase());
      const matched = jn.filter(n => un.some(u => u.includes(n) || n.includes(u))).length;
      semanticScore = matched / jn.length;
    }
  }

  const behavioralScore = await getBehavioralScore(userId, jobId);
  let raw = semanticScore * 0.7 + behavioralScore * 0.3;

  // Boost entry-level jobs for no-experience users so they surface at the top
  const noExp = opts.noExperience ?? (await userHasNoExperience(userId));
  if (noExp) {
    const jobLevel = opts.jobExperienceLevel
      ?? ((await sql`SELECT experience_level FROM jobs WHERE id = ${jobId}`)[0]?.experience_level as string | null);
    if (jobLevel === 'entry' || jobLevel === 'internship') {
      raw = Math.min(1, raw + 0.25); // +25 point boost
    }
  }

  return usingEmbeddings ? toMatchScore(raw) : Math.round(raw * 100);
}

// ── Upsert skill by name ──────────────────────────────────────────────────────

export async function upsertSkillByName(skillName: string): Promise<number> {
  const canonicalSkill = canonicalizeSkillName(skillName);
  const existing = await sql`SELECT id FROM skills WHERE name ILIKE ${canonicalSkill}`;
  if (existing.length > 0) return Number(existing[0].id);
  // id is serial — don't supply it
  const [inserted] = await sql`INSERT INTO skills (name) VALUES (${canonicalSkill}) RETURNING id`;
  return Number(inserted.id);
}

// ── Create job ────────────────────────────────────────────────────────────────

export async function createJob(jobData: {
  employerId: string | number;
  title: string;
  description: string;
  location: string;
  salaryMin: number;
  salaryMax: number;
  jobType: string;
  experienceLevel: string;
  skills: string[];
  deadline?: Date;
}) {
  const jobId = newId('job');

  await sql`
    INSERT INTO jobs (
      id, employer_id, title, description, location,
      salary_min, salary_max, job_type, experience_level,
      is_active, created_at, updated_at
    ) VALUES (
      ${jobId}, ${jobData.employerId}, ${jobData.title}, ${jobData.description}, ${jobData.location},
      ${jobData.salaryMin ?? null}, ${jobData.salaryMax ?? null},
      ${jobData.jobType ?? 'full-time'}, ${jobData.experienceLevel ?? 'mid'},
      true, NOW(), NOW()
    )
  `;

  for (const skillName of jobData.skills) {
    const skillId = await upsertSkillByName(skillName);
    const jsId = newId('js');
    await sql`
      INSERT INTO job_skills (id, job_id, skill_id, importance)
      VALUES (${jsId}, ${jobId}, ${skillId}, 'required')
      ON CONFLICT DO NOTHING
    `.catch(() => {});
  }

  await refreshJobEmbedding(jobId).catch(() => {});
  return { id: jobId, ...jobData };
}

// ── Update job ────────────────────────────────────────────────────────────────

export async function updateJob(jobId: string, updates: {
  title?: string;
  description?: string;
  location?: string;
  salaryMin?: number;
  salaryMax?: number;
  jobType?: string;
  experienceLevel?: string;
  isActive?: boolean;
}) {
  if (updates.title !== undefined)
    await sql`UPDATE jobs SET title = ${updates.title}, updated_at = NOW() WHERE id = ${jobId}`;
  if (updates.description !== undefined)
    await sql`UPDATE jobs SET description = ${updates.description}, updated_at = NOW() WHERE id = ${jobId}`;
  if (updates.location !== undefined)
    await sql`UPDATE jobs SET location = ${updates.location}, updated_at = NOW() WHERE id = ${jobId}`;
  if (updates.salaryMin !== undefined)
    await sql`UPDATE jobs SET salary_min = ${updates.salaryMin}, updated_at = NOW() WHERE id = ${jobId}`;
  if (updates.salaryMax !== undefined)
    await sql`UPDATE jobs SET salary_max = ${updates.salaryMax}, updated_at = NOW() WHERE id = ${jobId}`;
  if (updates.jobType !== undefined)
    await sql`UPDATE jobs SET job_type = ${updates.jobType}, updated_at = NOW() WHERE id = ${jobId}`;
  if (updates.experienceLevel !== undefined)
    await sql`UPDATE jobs SET experience_level = ${updates.experienceLevel}, updated_at = NOW() WHERE id = ${jobId}`;
  if (updates.isActive !== undefined)
    await sql`UPDATE jobs SET is_active = ${updates.isActive}, updated_at = NOW() WHERE id = ${jobId}`;

  if (updates.title !== undefined || updates.description !== undefined)
    await refreshJobEmbedding(jobId).catch(() => {});

  return { id: jobId, ...updates };
}

// ── Delete job ────────────────────────────────────────────────────────────────

export async function deleteJob(jobId: string): Promise<boolean> {
  await sql`DELETE FROM job_skills WHERE job_id = ${jobId}`.catch(() => {});
  await sql`DELETE FROM applications WHERE job_id = ${jobId}`.catch(() => {});
  await sql`DELETE FROM saved_jobs WHERE job_id = ${jobId}`.catch(() => {});
  const result = await sql`DELETE FROM jobs WHERE id = ${jobId} RETURNING id`;
  return result.length > 0;
}

// ── Search jobs ───────────────────────────────────────────────────────────────

export async function searchJobs(filters: {
  search?: string;
  location?: string;
  jobType?: string;
  minSalary?: number;
  maxSalary?: number;
  page?: number;
  limit?: number;
}) {
  const page = filters.page || 1;
  const limit = Math.min(filters.limit || 20, 100);
  const offset = (page - 1) * limit;

  let rows = await sql`
    SELECT j.*, ep.company_name AS company
    FROM jobs j
    LEFT JOIN employer_profiles ep ON ep.id = j.employer_id
    WHERE j.is_active = true
    ORDER BY j.created_at DESC
    LIMIT ${limit * 3} OFFSET ${offset}
  `;

  if (filters.search) {
    const q = filters.search.toLowerCase();
    rows = rows.filter((j) =>
      String(j.title ?? '').toLowerCase().includes(q) ||
      String(j.description ?? '').toLowerCase().includes(q)
    );
  }
  if (filters.location) {
    const loc = filters.location.toLowerCase();
    rows = rows.filter((j) => String(j.location ?? '').toLowerCase().includes(loc));
  }
  if (filters.jobType) rows = rows.filter((j) => String(j.job_type ?? '') === filters.jobType);
  if (filters.minSalary) rows = rows.filter((j) => Number(j.salary_min ?? 0) >= filters.minSalary!);
  if (filters.maxSalary) rows = rows.filter((j) => Number(j.salary_max ?? Infinity) <= filters.maxSalary!);

  const total = rows.length;
  return { jobs: rows.slice(0, limit), total, page, limit, totalPages: Math.ceil(total / limit) };
}

// ── Get jobs by employer ──────────────────────────────────────────────────────

export async function getJobsByEmployer(
  employerProfileId: string | number,
  options?: { limit?: number; offset?: number }
) {
  return sql`
    SELECT j.*, COUNT(DISTINCT a.id)::int AS applicant_count
    FROM jobs j
    LEFT JOIN applications a ON j.id = a.job_id
    WHERE j.employer_id = ${employerProfileId}
    GROUP BY j.id
    ORDER BY j.created_at DESC
    LIMIT ${options?.limit ?? 100}
    OFFSET ${options?.offset ?? 0}
  `;
}

// ── Employer job stats ────────────────────────────────────────────────────────

export async function getEmployerJobStats(employerProfileId: string | number) {
  const result = await sql`
    SELECT
      COUNT(*)::int                                          AS total_jobs,
      SUM(CASE WHEN is_active = true  THEN 1 ELSE 0 END)::int AS active_jobs,
      SUM(CASE WHEN is_active = false THEN 1 ELSE 0 END)::int AS closed_jobs
    FROM jobs
    WHERE employer_id = ${employerProfileId}
  `;
  return result[0] ?? { total_jobs: 0, active_jobs: 0, closed_jobs: 0 };
}
