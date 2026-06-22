export const runtime = 'nodejs';

import { neon } from '@neondatabase/serverless';
import { NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth/get-user';
import { countUserSkills } from '@backend/lib/skills/queries';

const sql = neon(process.env.DATABASE_URL!);

// Derive the current onboarding step from the profile data
function deriveCurrentStep(
  profile: { bio?: string | null; location?: string | null; jobType?: string | null },
  skillsCount: number,
  hasExperience: boolean,
): number {
  if (!profile.bio && !profile.location) return 0;
  if (skillsCount === 0) return 1;
  if (!hasExperience) return 2;
  return 3;
}

// GET - Returns { onboardingCompleted, currentStep, profileCompletion }
export async function GET() {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // ── Correct column name: "userId" not user_id ──────────────────────────
    const profileRows = await sql`
      SELECT bio, location, "jobType", "profileComplete"
      FROM job_seeker_profiles
      WHERE "userId" = ${user.id}
      LIMIT 1
    `;
    const profile = profileRows[0] ?? {};

    // Skills via canonical helper
    const skillsCount = await countUserSkills(user.id);

    // Experience — "jobSeekerId" references profile.id, not user.id
    let hasExperience = false;
    try {
      const profRow = await sql`SELECT id FROM job_seeker_profiles WHERE "userId" = ${user.id} LIMIT 1`;
      if (profRow[0]) {
        const expRows = await sql`
          SELECT COUNT(*)::int AS c FROM work_experiences WHERE "jobSeekerId" = ${profRow[0].id}
        `;
        hasExperience = Number(expRows[0]?.c ?? 0) > 0;
      }
    } catch { hasExperience = false; }

    // Use stored profileComplete if available, otherwise compute
    let profileCompletion: number;
    if (profile.profileComplete != null && Number(profile.profileComplete) > 0) {
      profileCompletion = Number(profile.profileComplete);
    } else {
      profileCompletion = 20; // base for registration
      if (profile.bio)        profileCompletion += 20;
      if (profile.location)   profileCompletion += 15;
      if (skillsCount >= 3)   profileCompletion += 25;
      if (hasExperience)      profileCompletion += 20;
      profileCompletion = Math.min(100, profileCompletion);
    }

    const onboardingCompleted = profileCompletion >= 60;
    const currentStep = deriveCurrentStep(profile, skillsCount, hasExperience);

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
      // Touch updatedAt — correct column name "userId"
      await sql`
        UPDATE job_seeker_profiles
        SET "updatedAt" = NOW()
        WHERE "userId" = ${user.id}
      `.catch(() => {});
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Onboarding POST error:', error);
    return NextResponse.json({ error: 'Failed to update onboarding state' }, { status: 500 });
  }
}
