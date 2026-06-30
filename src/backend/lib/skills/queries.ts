/**
 * Canonical user skill queries.
 * DB uses user_skills table: user_id, skill_id, proficiency, years_of_experience
 * NOTE: job_seeker_skills does NOT exist — use user_skills.
 */
import { sql } from '@backend/lib/db/client';

export interface UserSkillRow {
  name: string;
  proficiency?: string;
  yearsOfExperience?: number;
}

export async function getUserSkillNames(userId: string): Promise<string[]> {
  const rows = await getUserSkills(userId);
  return rows.map((r) => r.name);
}

export async function getUserSkills(userId: string): Promise<UserSkillRow[]> {
  try {
    const rows = await sql`
      SELECT s.name, us.proficiency, us.years_of_experience
      FROM user_skills us
      JOIN skills s ON s.id = us.skill_id
      WHERE us.user_id = ${userId}
      ORDER BY s.name
    `;
    return rows.map((r) => ({
      name: String(r.name),
      proficiency: r.proficiency ? String(r.proficiency) : undefined,
      yearsOfExperience: r.years_of_experience != null ? Number(r.years_of_experience) : undefined,
    }));
  } catch (e) {
    console.error('getUserSkills error:', e);
    return [];
  }
}

export async function countUserSkills(userId: string): Promise<number> {
  try {
    const rows = await sql`SELECT COUNT(*)::int AS c FROM user_skills WHERE user_id = ${userId}`;
    return Number(rows[0]?.c ?? 0);
  } catch {
    return 0;
  }
}
