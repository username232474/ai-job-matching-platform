import { neon } from '@neondatabase/serverless';
import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import jwt from 'jsonwebtoken';

const sql = neon(process.env.DATABASE_URL!);
const JWT_SECRET = process.env.JWT_SECRET || 'your-secret-key-change-this';

async function getCurrentUser() {
  const cookieStore = await cookies();
  const token = cookieStore.get('auth_token')?.value;
  if (!token) return null;
  try {
    return jwt.verify(token, JWT_SECRET) as any;
  } catch {
    return null;
  }
}

// GET - Get all available skills
export async function GET() {
  try {
    const skills = await sql`
      SELECT * FROM skills ORDER BY name
    `;
    return NextResponse.json({ skills });
  } catch (error) {
    return NextResponse.json({ error: 'Failed to fetch skills' }, { status: 500 });
  }
}

// POST - Add skill to user
export async function POST(request: Request) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { skillName, proficiency, yearsOfExperience } = await request.json();

    if (!skillName) {
      return NextResponse.json({ error: 'Skill name required' }, { status: 400 });
    }

    // Check if skill exists, if not create it
    let skill = await sql`
      SELECT * FROM skills WHERE name ILIKE ${skillName}
    `;

    let skillId;
    if (skill.length === 0) {
      const newSkill = await sql`
        INSERT INTO skills (name)
        VALUES (${skillName})
        RETURNING id
      `;
      skillId = newSkill[0].id;
    } else {
      skillId = skill[0].id;
    }

    // Check if user already has this skill
    const existing = await sql`
      SELECT * FROM user_skills
      WHERE user_id = ${user.id} AND skill_id = ${skillId}
    `;

    if (existing.length > 0) {
      // Update existing
      await sql`
        UPDATE user_skills
        SET proficiency = ${proficiency || 'beginner'},
            years_of_experience = ${yearsOfExperience || 0}
        WHERE user_id = ${user.id} AND skill_id = ${skillId}
      `;
    } else {
      // Add new
      await sql`
        INSERT INTO user_skills (user_id, skill_id, proficiency, years_of_experience)
        VALUES (${user.id}, ${skillId}, ${proficiency || 'beginner'}, ${yearsOfExperience || 0})
      `;
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Add skill error:', error);
    return NextResponse.json({ error: 'Failed to add skill' }, { status: 500 });
  }
}

// DELETE - Remove skill from user
export async function DELETE(request: Request) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const skillId = searchParams.get('skillId');

    if (!skillId) {
      return NextResponse.json({ error: 'Skill ID required' }, { status: 400 });
    }

    // First check if the user has this skill
    const existing = await sql`
      SELECT * FROM user_skills
      WHERE user_id = ${user.id} AND skill_id = ${parseInt(skillId)}
    `;

    if (existing.length === 0) {
      return NextResponse.json({ error: 'Skill not found for this user' }, { status: 404 });
    }

    // Delete the user_skill record
    await sql`
      DELETE FROM user_skills
      WHERE user_id = ${user.id} AND skill_id = ${parseInt(skillId)}
    `;

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Delete skill error:', error);
    return NextResponse.json({ error: 'Failed to remove skill' }, { status: 500 });
  }
}
