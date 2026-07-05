export const runtime = 'nodejs';

import { sql } from '@backend/lib/db/client';
import { NextResponse } from 'next/server';
import { getCurrentUser } from '@backend/lib/auth/get-user';
import { countUserSkills } from '@backend/lib/skills/queries';

function deriveCurrentStep(
  profile: { bio?: string | null; location?: string | null; "jobType"?: string | null; "hasNoExperience"?: boolean | null },
  skillsCount: number,
  hasExperience: boolean,
): number {
  if (!profile.bio && !profile.location) return 0;
  if (skillsCount === 0) return 1;
  // If user marked no experience, skip step 2 (job preferences already done at step 2)
  if (!hasExperience && !profile."hasNoExperience") return 2;
  return 3;
}

export async function GET() {
  try {
    const user = await getCurrentUser();
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const profileRows = await sql`
      SELECT bio, location, "jobType", "profileComplete", "hasNoExperience"
      FROM job_seeker_profiles
      WHERE "userId" = ${user.id}
      LIMIT 1
    `;
    const profile = profileRows[0] ?? {};

    const skillsCount = await countUserSkills(user.id);

    let hasExperience = false;
    try {
      const [r] = await sql`SELECT COUNT(*)::int AS c FROM work_experiences WHERE "userId" = ${user.id}`;
      hasExperience = Number(r?.c ?? 0) > 0;
    } catch { hasExperience = false; }

    let profileCompletion: number;
    if (profile."profileComplete" != null && Number(profile."profileComplete") > 0) {
      profileCompletion = Number(profile."profileComplete");
    } else {
      profileCompletion = 20;
      if (profile.bio)               profileCompletion += 20;
      if (profile.location)          profileCompletion += 15;
      if (skillsCount >= 3)          profileCompletion += 25;
      // Give full experience credit if user said they have none
      if (hasExperience || profile."hasNoExperience") profileCompletion += 20;
      profileCompletion = Math.min(100, profileCompletion);
    }

    const onboardingCompleted = profileCompletion >= 60;
    const currentStep = deriveCurrentStep(profile, skillsCount, hasExperience);

    return NextResponse.json({ onboardingCompleted, currentStep, profileCompletion });
  } catch (error) {
    console.error('Onboarding GET error:', error);
    return NextResponse.json({ error: 'Failed to fetch onboarding state' }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const user = await getCurrentUser();
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const body = await request.json();
    const { completed } = body as { step?: number; completed?: boolean };

    if (completed === true) {
      await sql`
        UPDATE job_seeker_profiles SET "updatedAt" = NOW() WHERE "userId" = ${user.id}
      `.catch(() => {});
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Onboarding POST error:', error);
    return NextResponse.json({ error: 'Failed to update onboarding state' }, { status: 500 });
  }
}
