import { sql } from '@backend/lib/db/client';
import { generateEmbedding, embeddingToJson, embeddingFromJson } from '@backend/lib/matching/embeddings';
import { cosineSimilarity, toMatchScore } from '@backend/lib/matching/similarity';
import { getBehavioralScore } from '@backend/lib/search/behavioral';
import { newId } from '@backend/lib/db/ids';
import { canonicalizeSkillName } from '@backend/lib/skills/canonicalizer';
import { getUserSkills as fetchUserSkillsFromDb } from '@backend/lib/skills/queries';
import { mapJobRow } from './serialize';
import type { Job, JobSkill } from '@shared/types/jobs';

export async function getJobSkills(jobId: string): Promise<JobSkill[]> {
  const rows = await sql`
    SELECT s.id, s.name, js.importance
    FROM job_skills js
    JOIN skills s ON s.id = js."skillId"
    WHERE js."jobId" = ${jobId}
  `;
  return rows.map((r) => ({
    id: String(r.id),
    name: String(r.name),
    importance: (r.importance || 'nice-to-have') as JobSkill['importance'],
  }));
}

export async function getJobById(jobId: string): Promise<Job | null> {
  const rows = await sql`
    SELECT j.*, ep."companyName" AS employer_company
    FROM jobs j
    LEFT JOIN employer_profiles ep ON ep.id = j."employerId"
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
    UPDATE jobs SET "jobEmbedding" = ${embeddingToJson(vector)}::vector, "updatedAt" = NOW()
    WHERE id = ${jobId}
  `;
}

export async function refreshUserProfileEmbedding(userId: string): Promise<number[]> {
  const profile = await sql`
    SELECT bio, location FROM job_seeker_profiles WHERE "userId" = ${userId}
  `;
  const experiences = await sql`
    SELECT position, company, description FROM work_experiences WHERE "jobSeekerId" = ${userId}
  `.catch(() => []);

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
    SET "profileEmbedding" = ${embeddingToJson(vector)}::vector, "updatedAt" = NOW()
    WHERE "userId" = ${userId}
  `;
  return vector;
}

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

export async function userHasNoExperience(userId: string): Promise<boolean> {
  const rows = await sql`
    SELECT "hasNoExperience" FROM job_seeker_profiles WHERE "userId" = ${userId} LIMIT 1
  `.catch(() => []);
  return rows[0]?.hasNoExperience === true;
}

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
    ?? ((await sql`SELECT "jobEmbedding" FROM jobs WHERE id = ${jobId}`)[0]?.jobEmbedding as string | null);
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

  const noExp = opts.noExperience ?? (await userHasNoExperience(userId));
  if (noExp) {
    const jobLevel = opts.jobExperienceLevel
      ?? ((await sql`SELECT "experienceLevel" FROM jobs WHERE id = ${jobId}`)[0]?.experienceLevel as string | null);
    if (jobLevel === 'entry' || jobLevel === 'internship') {
      raw = Math.min(1, raw + 0.25);
    }
  }

  return usingEmbeddings ? toMatchScore(raw) : Math.round(raw * 100);
}

export async function upsertSkillByName(skillName: string): Promise<string> {
  const canonicalSkill = canonicalizeSkillName(skillName);
  const existing = await sql`SELECT id FROM skills WHERE name ILIKE ${canonicalSkill}`;
  if (existing.length > 0) return String(existing[0].id);
  const skId = newId('sk');
  const [inserted] = await sql`INSERT INTO skills (id, name) VALUES (${skId}, ${canonicalSkill}) RETURNING id`;
  return String(inserted.id);
}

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
  deadline?: Date;
}) {
  const jobId = newId('job');

  await sql`
    INSERT INTO jobs (
      id, "employerId", title, description, location,
      "salaryMin", "salaryMax", "jobType", "experienceLevel",
      "isActive", "createdAt", "updatedAt"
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
      INSERT INTO job_skills (id, "jobId", "skillId", importance)
      VALUES (${jsId}, ${jobId}, ${skillId}, 'required')
      ON CONFLICT DO NOTHING
    `.catch(() => {});
  }

  await refreshJobEmbedding(jobId).catch(() => {});
  return { id: jobId, ...jobData };
}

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
    await sql`UPDATE jobs SET title = ${updates.title}, "updatedAt" = NOW() WHERE id = ${jobId}`;
  if (updates.description !== undefined)
    await sql`UPDATE jobs SET description = ${updates.description}, "updatedAt" = NOW() WHERE id = ${jobId}`;
  if (updates.location !== undefined)
    await sql`UPDATE jobs SET location = ${updates.location}, "updatedAt" = NOW() WHERE id = ${jobId}`;
  if (updates.salaryMin !== undefined)
    await sql`UPDATE jobs SET "salaryMin" = ${updates.salaryMin}, "updatedAt" = NOW() WHERE id = ${jobId}`;
  if (updates.salaryMax !== undefined)
    await sql`UPDATE jobs SET "salaryMax" = ${updates.salaryMax}, "updatedAt" = NOW() WHERE id = ${jobId}`;
  if (updates.jobType !== undefined)
    await sql`UPDATE jobs SET "jobType" = ${updates.jobType}, "updatedAt" = NOW() WHERE id = ${jobId}`;
  if (updates.experienceLevel !== undefined)
    await sql`UPDATE jobs SET "experienceLevel" = ${updates.experienceLevel}, "updatedAt" = NOW() WHERE id = ${jobId}`;
  if (updates.isActive !== undefined)
    await sql`UPDATE jobs SET "isActive" = ${updates.isActive}, "updatedAt" = NOW() WHERE id = ${jobId}`;

  if (updates.title !== undefined || updates.description !== undefined)
    await refreshJobEmbedding(jobId).catch(() => {});

  return { id: jobId, ...updates };
}

export async function deleteJob(jobId: string): Promise<boolean> {
  await sql`DELETE FROM job_skills WHERE "jobId" = ${jobId}`.catch(() => {});
  await sql`DELETE FROM applications WHERE "jobId" = ${jobId}`.catch(() => {});
  await sql`DELETE FROM saved_jobs WHERE "jobId" = ${jobId}`.catch(() => {});
  const result = await sql`DELETE FROM jobs WHERE id = ${jobId} RETURNING id`;
  return result.length > 0;
}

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
    SELECT j.*, ep."companyName" AS company
    FROM jobs j
    LEFT JOIN employer_profiles ep ON ep.id = j."employerId"
    WHERE j."isActive" = true
    ORDER BY j."createdAt" DESC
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
  if (filters.jobType) rows = rows.filter((j) => String(j.jobType ?? '') === filters.jobType);
  if (filters.minSalary) rows = rows.filter((j) => Number(j.salaryMin ?? 0) >= filters.minSalary!);
  if (filters.maxSalary) rows = rows.filter((j) => Number(j.salaryMax ?? Infinity) <= filters.maxSalary!);

  const total = rows.length;
  return { jobs: rows.slice(0, limit), total, page, limit, totalPages: Math.ceil(total / limit) };
}

export async function getJobsByEmployer(
  employerProfileId: string,
  options?: { limit?: number; offset?: number }
) {
  return sql`
    SELECT j.*, COUNT(DISTINCT a.id)::int AS applicant_count
    FROM jobs j
    LEFT JOIN applications a ON j.id = a."jobId"
    WHERE j."employerId" = ${employerProfileId}
    GROUP BY j.id
    ORDER BY j."createdAt" DESC
    LIMIT ${options?.limit ?? 100}
    OFFSET ${options?.offset ?? 0}
  `;
}

export async function getEmployerJobStats(employerProfileId: string) {
  const result = await sql`
    SELECT
      COUNT(*)::int AS total_jobs,
      SUM(CASE WHEN "isActive" = true  THEN 1 ELSE 0 END)::int AS active_jobs,
      SUM(CASE WHEN "isActive" = false THEN 1 ELSE 0 END)::int AS closed_jobs
    FROM jobs
    WHERE "employerId" = ${employerProfileId}
  `;
  return result[0] ?? { total_jobs: 0, active_jobs: 0, closed_jobs: 0 };
}
