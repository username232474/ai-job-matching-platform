/**
 * Canonical user skill queries — job_seeker_skills via profile.
 * Falls back to legacy user_skills when present (older migrations / seed data).
 */
import { neon } from '@neondatabase/serverless';

const sql = neon(process.env.DATABASE_URL!);

export interface UserSkillRow {
  name: string;
  proficiency?: string;
  yearsOfExperience?: number;
}

/** Skill names for the given user (canonical path first, legacy fallback). */
export async function getUserSkillNames(userId: string): Promise<string[]> {
  const rows = await getUserSkills(userId);
  return rows.map((r) => r.name);
}

/** Full skill rows for the given user. */
export async function getUserSkills(userId: string): Promise<UserSkillRow[]> {
  try {
    const rows = await sql`
      SELECT s.name, jss.proficiency, jss."yearsOfExperience"
      FROM job_seeker_skills jss
      JOIN skills s ON s.id = jss."skillId"
      JOIN job_seeker_profiles jsp ON jsp.id = jss."jobSeekerId"
      WHERE jsp."userId" = ${userId}
      ORDER BY s.name
    `;
    if (rows.length > 0) {
      return rows.map((r) => ({
        name: String(r.name),
        proficiency: r.proficiency ? String(r.proficiency) : undefined,
        yearsOfExperience: r.yearsOfExperience != null ? Number(r.yearsOfExperience) : undefined,
      }));
    }
  } catch {
    /* try legacy table */
  }

  try {
    const rows = await sql`
      SELECT s.name FROM user_skills us
      JOIN skills s ON s.id = us.skill_id
      WHERE us.user_id = ${userId}
      ORDER BY s.name
    `;
    return rows.map((r) => ({ name: String(r.name) }));
  } catch {
    return [];
  }
}

/** Count skills linked to a user profile. */
export async function countUserSkills(userId: string): Promise<number> {
  try {
    const rows = await sql`
      SELECT COUNT(*)::int AS c
      FROM job_seeker_skills jss
      JOIN job_seeker_profiles jsp ON jsp.id = jss."jobSeekerId"
      WHERE jsp."userId" = ${userId}
    `;
    const c = Number(rows[0]?.c ?? 0);
    if (c > 0) return c;
  } catch {
    /* legacy */
  }

  try {
    const rows = await sql`
      SELECT COUNT(*)::int AS c FROM user_skills WHERE user_id = ${userId}
    `;
    return Number(rows[0]?.c ?? 0);
  } catch {
    return 0;
  }
}
