export const runtime = 'nodejs';

/**
 * GET  /api/onboarding  — get current onboarding state
 * POST /api/onboarding  — update onboarding step / mark complete
 */

import { NextResponse } from 'next/server';
import { getCurrentUser } from '@backend/lib/auth/get-user';
import { neon } from '@neondatabase/serverless';

const sql = neon(process.env.DATABASE_URL!);

export async function GET() {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const rows = await sql`
    SELECT "onboardingStep", "onboardingCompleted"
    FROM users WHERE id = ${user.id}
  `;

  const row = rows[0] ?? {};
  return NextResponse.json({
    onboardingStep: Number(row.onboardingStep ?? 0),
    onboardingCompleted: Boolean(row.onboardingCompleted ?? false),
  });
}

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const body = await request.json();
  const { step, completed = false } = body;

  // Graceful: if columns don't exist yet, just return success
  try {
    if (completed) {
      await sql`
        UPDATE users 
        SET "onboardingCompleted" = true, "onboardingStep" = ${step ?? 99}, "updatedAt" = NOW()
        WHERE id = ${user.id}
      `;
    } else {
      await sql`
        UPDATE users 
        SET "onboardingStep" = ${step ?? 0}, "updatedAt" = NOW()
        WHERE id = ${user.id}
      `;
    }
  } catch (err) {
    // Column may not exist in older DB — silently succeed
    console.warn('onboarding columns not yet in DB:', err);
  }

  return NextResponse.json({ success: true });
}
