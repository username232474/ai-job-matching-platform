import { neon } from '@neondatabase/serverless';
import {
  generateEmbedding,
  embeddingToJson,
  embeddingFromJson,
} from '@backend/lib/matching/embeddings';
import { newId } from '@backend/lib/db/ids';
import { mapJobRow } from './serialize';
import type { Job, JobSkill } from '@shared/types/jobs';

const sql = neon(process.env.DATABASE_URL!);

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
    SELECT j.*, ep."companyName" as employer_company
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
    UPDATE jobs SET "jobEmbedding" = ${embeddingToJson(vector)}, "updatedAt" = NOW()
    WHERE id = ${jobId}
  `;
}

export async function refreshUserProfileEmbedding(userId: string): Promise<number[]> {
  const profile = await sql`
    SELECT bio, location FROM job_seeker_profiles WHERE "userId" = ${userId}
  `;
  const experiences = await sql`
    SELECT position, company, description FROM work_experiences WHERE "jobSeekerId" = ${userId}
  `;
  const bio = profile[0]?.bio ?? '';
  const expText = experiences
    .map((e) => `${e.position} at ${e.company}: ${e.description ?? ''}`)
    .join('. ');
  const text = `Bio: ${bio}. Location: ${profile[0]?.location ?? ''}. Experience: ${expText}`;
  const vector = await generateEmbedding(text);
  await sql`
    UPDATE job_seeker_profiles
    SET "profileEmbedding" = ${embeddingToJson(vector)}, "updatedAt" = NOW()
    WHERE "userId" = ${userId}
  `;
  return vector;
}

export async function getUserSkills(
  userId: string
): Promise<{ name: string; proficiency: string }[]> {
  const rows = await sql`
    SELECT s.name, jss.proficiency
    FROM job_seeker_skills jss
    JOIN skills s ON s.id = jss."skillId"
    JOIN job_seeker_profiles jsp ON jsp.id = jss."jobSeekerId"
    WHERE jsp."userId" = ${userId}
  `;
  if (rows.length > 0) {
    return rows.map((r) => ({
      name: String(r.name),
      proficiency: String(r.proficiency ?? 'intermediate'),
    }));
  }

  const profile = await sql`SELECT bio FROM job_seeker_profiles WHERE "userId" = ${userId}`;
  const bio = String(profile[0]?.bio ?? '').toLowerCase();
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
  const existing = await sql`SELECT id FROM skills WHERE name ILIKE ${skillName}`;
  if (existing.length > 0) return String(existing[0].id);
  const id = newId('skill');
  await sql`
    INSERT INTO skills (id, name, "createdAt", "updatedAt")
    VALUES (${id}, ${skillName}, NOW(), NOW())
  `;
  return id;
}
