export const runtime = 'nodejs';

import { neon } from '@neondatabase/serverless';
import { NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth/get-user';

const sql = neon(process.env.DATABASE_URL!);

// GET — all available skills
export async function GET() {
  try {
    const skills = await sql`SELECT id, name, category FROM skills ORDER BY name`;
    return NextResponse.json({ skills });
  } catch {
    return NextResponse.json({ error: 'Failed to fetch skills' }, { status: 500 });
  }
}

// POST — add skill to user (via user_skills table which exists in DB)
export async function POST(request: Request) {
  try {
    const user = await getCurrentUser();
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const { skillName } = await request.json();
    if (!skillName) return NextResponse.json({ error: 'Skill name required' }, { status: 400 });

    // Upsert skill
    let skill = await sql`SELECT id FROM skills WHERE name ILIKE ${skillName} LIMIT 1`;
    if (!skill.length) {
      skill = await sql`INSERT INTO skills (name) VALUES (${skillName}) RETURNING id`;
    }
    const skillId = skill[0].id;

    // Upsert into user_skills
    const existing = await sql`
      SELECT id FROM user_skills WHERE user_id = ${user.id} AND skill_id = ${skillId}
    `.catch(() => []);

    if (!existing.length) {
      await sql`
        INSERT INTO user_skills (user_id, skill_id) VALUES (${user.id}, ${skillId})
      `.catch(() => {});
    }

    return NextResponse.json({ success: true, skillId });
  } catch (error) {
    console.error('Add skill error:', error);
    return NextResponse.json({ error: 'Failed to add skill' }, { status: 500 });
  }
}

// DELETE — remove skill from user
export async function DELETE(request: Request) {
  try {
    const user = await getCurrentUser();
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const skillId = new URL(request.url).searchParams.get('skillId');
    if (!skillId) return NextResponse.json({ error: 'skillId required' }, { status: 400 });

    await sql`
      DELETE FROM user_skills WHERE user_id = ${user.id} AND skill_id = ${skillId}
    `.catch(() => {});

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Delete skill error:', error);
    return NextResponse.json({ error: 'Failed to remove skill' }, { status: 500 });
  }
}
