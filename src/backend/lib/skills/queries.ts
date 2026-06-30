/**
 * Canonical user skill queries — DB uses job_seeker_skills + job_seeker_profiles (camelCase).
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
      SELECT s.name, jss.proficiency, jss."yearsOfExperience"
      FROM job_seeker_skills jss
      JOIN job_seeker_profiles jsp ON jsp.id = jss."jobSeekerId"
      JOIN skills s ON s.id = jss."skillId"
      WHERE jsp."userId" = ${userId}
      ORDER BY s.name
    `;
    return rows.map((r) => ({
      name: String(r.name),
      proficiency: r.proficiency ? String(r.proficiency) : undefined,
      yearsOfExperience: r.yearsOfExperience != null ? Number(r.yearsOfExperience) : undefined,
    }));
  } catch (e) {
    console.error('getUserSkills error:', e);
    return [];
  }
}

export async function countUserSkills(userId: string): Promise<number> {
  try {
    const rows = await sql`
      SELECT COUNT(*)::int AS c
      FROM job_seeker_skills jss
      JOIN job_seeker_profiles jsp ON jsp.id = jss."jobSeekerId"
      WHERE jsp."userId" = ${userId}
    `;
    return Number(rows[0]?.c ?? 0);
  } catch {
    return 0;
  }
}
