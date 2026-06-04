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
      SELECT bio, location, "jobType", "profileComplete"
      FROM job_seeker_profiles
      WHERE "userId" = ${user.id}
      LIMIT 1
    `;

    const profile = profileRows[0] || {};

    // Count skills
    let skillsCount = 0;
    if (profileRows[0]) {
      const skillsRows = await sql`
        SELECT COUNT(*)::int AS c
        FROM job_seeker_skills jss
        JOIN job_seeker_profiles jsp ON jsp.id = jss."jobSeekerId"
        WHERE jsp."userId" = ${user.id}
      `;
      skillsCount = Number(skillsRows[0]?.c ?? 0);
    }

    const profileCompletion: number = Number(profile.profileComplete ?? 0);
    const onboardingCompleted: boolean = profileCompletion >= 60;
    const currentStep: number = onboardingCompleted
      ? 3
      : deriveCurrentStep(profile, skillsCount);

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
      // Mark onboarding done by bumping profileComplete to at least 60
      await sql`
        UPDATE job_seeker_profiles
        SET "profileComplete" = GREATEST("profileComplete", 60),
            "updatedAt" = NOW()
        WHERE "userId" = ${user.id}
      `;
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Onboarding POST error:', error);
    return NextResponse.json({ error: 'Failed to update onboarding state' }, { status: 500 });
  }
}
