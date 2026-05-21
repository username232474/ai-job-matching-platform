import { neon } from '@neondatabase/serverless';
import { generateEmbedding, embeddingToJson, embeddingFromJson } from '@/lib/matching/embeddings';
import { mapJobRow } from './serialize';
import type { Job, JobSkill } from '@/lib/types/jobs';

const sql = neon(process.env.DATABASE_URL!);

export async function getJobSkills(jobId: number): Promise<JobSkill[]> {
  const rows = await sql`
    SELECT s.id, s.name, js.importance
    FROM job_skills js
    JOIN skills s ON s.id = js.skill_id
    WHERE js.job_id = ${jobId}
  `;
  return rows.map((r) => ({
    id: Number(r.id),
    name: String(r.name),
    importance: (r.importance || 'nice-to-have') as JobSkill['importance'],
  }));
}

export async function getJobById(jobId: number): Promise<Job | null> {
  const rows = await sql`
    SELECT j.*, u.name as employer_name
    FROM jobs j
    LEFT JOIN users u ON u.id = j.employer_id
    WHERE j.id = ${jobId}
  `;
  if (rows.length === 0) return null;
  const skills = await getJobSkills(jobId);
  return mapJobRow(rows[0] as Record<string, unknown>, skills);
}

export async function refreshJobEmbedding(jobId: number): Promise<void> {
  const job = await getJobById(jobId);
  if (!job) return;
  const skillText = job.skills.map((s) => s.name).join(', ');
  const text = `${job.title}. ${job.description}. Skills: ${skillText}`;
  const vector = await generateEmbedding(text);
  await sql`
    UPDATE jobs SET embedding = ${embeddingToJson(vector)}, updated_at = NOW()
    WHERE id = ${jobId}
  `;
}

export async function refreshUserProfileEmbedding(userId: number): Promise<number[]> {
  const skills = await sql`
    SELECT s.name, us.proficiency
    FROM user_skills us
    JOIN skills s ON s.id = us.skill_id
    WHERE us.user_id = ${userId}
  `;
  const profile = await sql`
    SELECT bio, location FROM job_seeker_profiles WHERE user_id = ${userId}
  `;
  const bio = profile[0]?.bio ?? '';
  const skillText = skills.map((s) => `${s.name} (${s.proficiency})`).join(', ');
  const text = `Bio: ${bio}. Skills: ${skillText}`;
  const vector = await generateEmbedding(text);
  return vector;
}

export async function getUserSkills(userId: number) {
  return sql`
    SELECT s.name, us.proficiency
    FROM user_skills us
    JOIN skills s ON s.id = us.skill_id
    WHERE us.user_id = ${userId}
  `;
}

export async function getJobEmbedding(jobId: number): Promise<number[] | null> {
  const rows = await sql`SELECT embedding FROM jobs WHERE id = ${jobId}`;
  return embeddingFromJson(rows[0]?.embedding as string | null);
}

export async function upsertSkillByName(skillName: string): Promise<number> {
  const existing = await sql`SELECT id FROM skills WHERE name ILIKE ${skillName}`;
  if (existing.length > 0) return Number(existing[0].id);
  const created = await sql`
    INSERT INTO skills (name) VALUES (${skillName}) RETURNING id
  `;
  return Number(created[0].id);
}
