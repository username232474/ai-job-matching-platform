export const runtime = 'nodejs';

import { neon } from '@neondatabase/serverless';
import { NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth/get-user';

const sql = neon(process.env.DATABASE_URL!);

// Derive the current onboarding step from the profile data
function deriveCurrentStep(profile: {
  bio?: string | null;
  location?: string | null;
  jobType?: string | null;
}, skillsCount: number): number {
  // Step 0 = no bio and no location
  if (!profile.bio && !profile.location) return 0;
  // Step 1 = has bio/location but no skills
  if (skillsCount === 0) return 1;
  // Step 2 = has skills but no jobType preference
  if (!profile.jobType) return 2;
  // Step 3 = completed all steps
  return 3;
}

// GET - Returns { onboardingCompleted, currentStep, profileCompletion }
export async function GET() {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const profileRows = await sql`
      SELECT bio, location
      FROM job_seeker_profiles
      WHERE user_id = ${user.id}
      LIMIT 1
    `;

    const profile = profileRows[0] || {};

    // Count skills via user_skills table
    let skillsCount = 0;
    try {
      const skillsRows = await sql`
        SELECT COUNT(*)::int AS c FROM user_skills WHERE user_id = ${user.id}
      `;
      skillsCount = Number(skillsRows[0]?.c ?? 0);
    } catch { skillsCount = 0; }

    // Count experience
    const expRows = await sql`SELECT COUNT(*)::int as c FROM work_experiences WHERE user_id = ${user.id}`;
    const hasExperience = Number(expRows[0]?.c ?? 0) > 0;

    // Compute completeness score
    let profileCompletion = 20; // base for registration
    if (profile?.bio) profileCompletion += 20;
    if (profile?.location) profileCompletion += 15;
    if (skillsCount >= 3) profileCompletion += 25;
    if (hasExperience) profileCompletion += 20;
    profileCompletion = Math.min(100, profileCompletion);

    const onboardingCompleted = profileCompletion >= 60;
    const currentStep = !profile?.bio ? 0 : skillsCount === 0 ? 1 : !hasExperience ? 2 : 3;

    return NextResponse.json({
      onboardingCompleted,
      currentStep,
      profileCompletion,
    });
  } catch (error) {
    console.error('Onboarding GET error:', error);
    return NextResponse.json({ error: 'Failed to fetch onboarding state' }, { status: 500 });
  }
}

// POST - { step: number, completed?: boolean }
export async function POST(request: Request) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await request.json();
    const { completed } = body as { step?: number; completed?: boolean };

    if (completed === true) {
      // Just mark the profile as having a bio if missing, to indicate onboarding done
      await sql`
        UPDATE job_seeker_profiles
        SET updated_at = NOW()
        WHERE user_id = ${user.id}
      `.catch(() => {});
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Onboarding POST error:', error);
    return NextResponse.json({ error: 'Failed to update onboarding state' }, { status: 500 });
  }
}
