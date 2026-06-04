import { neon } from '@neondatabase/serverless';
import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import jwt from 'jsonwebtoken';
import { newId } from '@backend/lib/db/ids';
import { upsertSkillByName } from '@backend/lib/jobs/service';

const sql = neon(process.env.DATABASE_URL!);
const JWT_SECRET = process.env.JWT_SECRET || 'your-secret-key-change-this';

interface JWTPayload {
  id: string;
  email: string;
  name: string;
  role: string;
}

async function getCurrentUser(): Promise<JWTPayload | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get('auth_token')?.value;
  if (!token) return null;
  try {
    return jwt.verify(token, JWT_SECRET) as JWTPayload;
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
  } catch {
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
    const skillId = await upsertSkillByName(skillName);

    // Get user's profile ID
    const profile = await sql`
      SELECT id FROM job_seeker_profiles WHERE "userId" = ${user.id}
    `;
    
    if (profile.length === 0) {
      return NextResponse.json({ error: 'Job seeker profile not found' }, { status: 404 });
    }
    const jobSeekerId = profile[0].id;

    // Check if user already has this skill in job_seeker_skills
    const existing = await sql`
      SELECT * FROM job_seeker_skills
      WHERE "jobSeekerId" = ${jobSeekerId} AND "skillId" = ${skillId}
    `;

    if (existing.length > 0) {
      await sql`
        UPDATE job_seeker_skills
        SET proficiency = ${proficiency || 'beginner'},
            "yearsOfExperience" = ${yearsOfExperience ? parseInt(yearsOfExperience) : 0},
            "updatedAt" = NOW()
        WHERE "jobSeekerId" = ${jobSeekerId} AND "skillId" = ${skillId}
      `;
    } else {
      const jssId = newId('jss');
      await sql`
        INSERT INTO job_seeker_skills (id, "jobSeekerId", "skillId", proficiency, "yearsOfExperience", "createdAt", "updatedAt")
        VALUES (${jssId}, ${jobSeekerId}, ${skillId}, ${proficiency || 'beginner'}, ${yearsOfExperience ? parseInt(yearsOfExperience) : 0}, NOW(), NOW())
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

    const profile = await sql`
      SELECT id FROM job_seeker_profiles WHERE "userId" = ${user.id}
    `;
    
    if (profile.length === 0) {
      return NextResponse.json({ error: 'Job seeker profile not found' }, { status: 404 });
    }
    const jobSeekerId = profile[0].id;

    await sql`
      DELETE FROM job_seeker_skills
      WHERE "jobSeekerId" = ${jobSeekerId} AND "skillId" = ${skillId}
    `;

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Delete skill error:', error);
    return NextResponse.json({ error: 'Failed to remove skill' }, { status: 500 });
  }
}

