export const runtime = 'nodejs';

/**
 * Skills API
 * DB uses:
 *   skills:      id (serial), name, category
 *   user_skills: id (serial), user_id (integer), skill_id (integer),
 *                proficiency, years_of_experience
 * NOTE: job_seeker_skills does NOT exist in this DB — use user_skills.
 */
import { sql } from '@backend/lib/db/client';
import { NextResponse } from 'next/server';
import { getCurrentUser } from '@backend/lib/auth/get-user';
import { canonicalizeSkillName } from '@backend/lib/skills/canonicalizer';
import { refreshUserProfileEmbedding } from '@backend/lib/jobs/service';

// GET — all skills for autocomplete
export async function GET() {
  try {
    const skills = await sql`SELECT id, name, category FROM skills ORDER BY name`;
    return NextResponse.json({ skills });
  } catch {
    return NextResponse.json({ error: 'Failed to fetch skills' }, { status: 500 });
  }
}

// POST — add skill to current user
export async function POST(request: Request) {
  try {
    const user = await getCurrentUser();
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const body = await request.json();
    const skillName = body.skillName?.trim();
    const proficiency = body.proficiency || 'beginner';
    const yearsOfExperience = Math.max(0, Math.min(50, Number(body.yearsOfExperience) || 0));

    if (!skillName) return NextResponse.json({ error: 'Skill name is required' }, { status: 400 });

    const canonical = canonicalizeSkillName(skillName);

    // Find or insert skill (id is serial)
    let skillRows = await sql`SELECT id FROM skills WHERE name = ${canonical}`;
    if (skillRows.length === 0) {
      skillRows = await sql`INSERT INTO skills (name) VALUES (${canonical}) RETURNING id`;
    }
    const skillId = skillRows[0].id;

    // Upsert into user_skills
    const existing = await sql`
      SELECT id FROM user_skills WHERE user_id = ${user.id} AND skill_id = ${skillId}
    `;

    if (existing.length > 0) {
      await sql`
        UPDATE user_skills
        SET proficiency = ${proficiency}, years_of_experience = ${yearsOfExperience}
        WHERE user_id = ${user.id} AND skill_id = ${skillId}
      `;
      refreshUserProfileEmbedding(user.id).catch(() => {});
      return NextResponse.json({ success: true, skillId, updated: true });
    }

    await sql`
      INSERT INTO user_skills (user_id, skill_id, proficiency, years_of_experience)
      VALUES (${user.id}, ${skillId}, ${proficiency}, ${yearsOfExperience})
    `;

    refreshUserProfileEmbedding(user.id).catch(() => {});
    return NextResponse.json({ success: true, skillId });
  } catch (error) {
    console.error('Add skill error:', error);
    return NextResponse.json({ error: 'Failed to add skill', details: String(error) }, { status: 500 });
  }
}

// DELETE — remove skill from current user
export async function DELETE(request: Request) {
  try {
    const user = await getCurrentUser();
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const skillIdRaw = new URL(request.url).searchParams.get('skillId');
    if (!skillIdRaw) return NextResponse.json({ error: 'skillId is required' }, { status: 400 });
    const skillId = parseInt(skillIdRaw, 10);
    if (isNaN(skillId)) return NextResponse.json({ error: 'Invalid skillId' }, { status: 400 });

    await sql`DELETE FROM user_skills WHERE user_id = ${user.id} AND skill_id = ${skillId}`;

    refreshUserProfileEmbedding(user.id).catch(() => {});
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Delete skill error:', error);
    return NextResponse.json({ error: 'Failed to remove skill', details: String(error) }, { status: 500 });
  }
}
