export const runtime = 'nodejs';

import { NextResponse } from 'next/server';
import { getCurrentUser, requireRole } from '@/lib/auth/get-user';
import { getEmployerJobsWithStats } from '@/lib/jobs/my-jobs';

// GET — employer's jobs with applicant counts (matches Abebech api/jobs/my)
export async function GET() {
  try {
    const user = requireRole(await getCurrentUser(), ['employer', 'admin']);
    if (!user) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const { jobs, stats } = await getEmployerJobsWithStats(user);
    return NextResponse.json({ jobs, stats });
  } catch (error) {
    console.error('GET jobs/my error:', error);
    return NextResponse.json({ error: 'Failed to fetch jobs' }, { status: 500 });
  }
}
