export const runtime = 'nodejs';

/**
 * Skills API
 * Confirmed DB columns:
 *   skills:           id, name, category, description, createdAt, updatedAt
 *   job_seeker_skills: id, jobSeekerId, skillId, proficiency, yearsOfExperience, createdAt, updatedAt
 *   job_seeker_profiles: id, userId, ...
 */
import { sql } from '@backend/lib/db/client';
import { NextResponse } from 'next/server';
import { getCurrentUser } from '@backend/lib/auth/get-user';
import { newId } from '@backend/lib/db/ids';
import { canonicalizeSkillName } from '@backend/lib/skills/canonicalizer';
import { refreshUserProfileEmbedding } from '@backend/lib/jobs/service';

export async function GET() {
  try {
    const skills = await sql`SELECT id, name, category FROM skills ORDER BY name`;
    return NextResponse.json({ skills });
  } catch {
    return NextResponse.json({ error: 'Failed to fetch skills' }, { status: 500 });
  }
}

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

    // Find or create skill
    let skillRows = await sql`SELECT id FROM skills WHERE name = ${canonical}`;
    if (skillRows.length === 0) {
      const sid = newId('sk');
      await sql`INSERT INTO skills (id, name, "createdAt", "updatedAt") VALUES (${sid}, ${canonical}, NOW(), NOW())`;
      skillRows = await sql`SELECT id FROM skills WHERE name = ${canonical}`;
    }
    const skillId = String(skillRows[0].id);

    // Get or create job_seeker_profile
    let profileRows = await sql`SELECT id FROM job_seeker_profiles WHERE "userId" = ${user.id}`;
    if (profileRows.length === 0) {
      const pid = newId('jsp');
      try {
        await sql`INSERT INTO job_seeker_profiles (id, "userId", "createdAt", "updatedAt") VALUES (${pid}, ${user.id}, NOW(), NOW())`;
        profileRows = await sql`SELECT id FROM job_seeker_profiles WHERE "userId" = ${user.id}`;
      } catch {
        profileRows = await sql`SELECT id FROM job_seeker_profiles WHERE "userId" = ${user.id}`;
        if (profileRows.length === 0) {
          return NextResponse.json({ error: 'Could not create profile. Please complete onboarding.' }, { status: 400 });
        }
      }
    }
    const profileId = String(profileRows[0].id);

    // Upsert into job_seeker_skills (jobSeekerId = profile id)
    const existing = await sql`
      SELECT id FROM job_seeker_skills WHERE "jobSeekerId" = ${profileId} AND "skillId" = ${skillId}
    `;

    if (existing.length > 0) {
      await sql`
        UPDATE job_seeker_skills
        SET proficiency = ${proficiency}, "yearsOfExperience" = ${yearsOfExperience}, "updatedAt" = NOW()
        WHERE "jobSeekerId" = ${profileId} AND "skillId" = ${skillId}
      `;
      refreshUserProfileEmbedding(user.id).catch(() => {});
      return NextResponse.json({ success: true, skillId, updated: true });
    }

    const id = newId('jss');
    await sql`
      INSERT INTO job_seeker_skills (id, "jobSeekerId", "skillId", proficiency, "yearsOfExperience", "createdAt", "updatedAt")
      VALUES (${id}, ${profileId}, ${skillId}, ${proficiency}, ${yearsOfExperience}, NOW(), NOW())
    `;

    refreshUserProfileEmbedding(user.id).catch(() => {});
    return NextResponse.json({ success: true, skillId });
  } catch (error) {
    console.error('Add skill error:', error);
    return NextResponse.json({ error: 'Failed to add skill', details: String(error) }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
  try {
    const user = await getCurrentUser();
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const skillId = new URL(request.url).searchParams.get('skillId');
    if (!skillId) return NextResponse.json({ error: 'skillId is required' }, { status: 400 });

    const profileRows = await sql`SELECT id FROM job_seeker_profiles WHERE "userId" = ${user.id}`;
    if (profileRows.length === 0) return NextResponse.json({ success: true });

    const profileId = String(profileRows[0].id);
    await sql`DELETE FROM job_seeker_skills WHERE "jobSeekerId" = ${profileId} AND "skillId" = ${skillId}`;

    refreshUserProfileEmbedding(user.id).catch(() => {});
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Delete skill error:', error);
    return NextResponse.json({ error: 'Failed to remove skill', details: String(error) }, { status: 500 });
  }
}
