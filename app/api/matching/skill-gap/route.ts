export const runtime = 'nodejs';
export const maxDuration = 60;

import { NextResponse } from 'next/server';
import { getCurrentUser, requireRole } from '@/lib/auth/get-user';
import {
  getJobById,
  getJobEmbedding,
  getUserSkills,
  refreshJobEmbedding,
  refreshUserProfileEmbedding,
} from '@/lib/jobs/service';
import { buildSkillGapReport } from '@/lib/matching/skill-gap';

export async function GET(request: Request) {
  try {
    const user = requireRole(await getCurrentUser(), ['job_seeker', 'admin']);
    if (!user) {
      return NextResponse.json({ error: 'Job seeker access required' }, { status: 403 });
    }

    const jobId = Number(new URL(request.url).searchParams.get('jobId'));
    if (!jobId) {
      return NextResponse.json({ error: 'jobId required' }, { status: 400 });
    }

    const job = await getJobById(jobId);
    if (!job) {
      return NextResponse.json({ error: 'Job not found' }, { status: 404 });
    }

    let jobEmbedding = await getJobEmbedding(jobId);
    if (!jobEmbedding) {
      await refreshJobEmbedding(jobId);
      jobEmbedding = await getJobEmbedding(jobId);
    }

    const userSkills = await getUserSkills(user.id);
    let profileEmbedding: number[] | null = null;
    try {
      profileEmbedding = await refreshUserProfileEmbedding(user.id);
    } catch {
      profileEmbedding = null;
    }

    const report = await buildSkillGapReport(
      jobId,
      job.skills.map((s) => ({ name: s.name, importance: s.importance })),
      userSkills.map((s) => ({
        name: String(s.name),
        proficiency: String(s.proficiency ?? ''),
      })),
      profileEmbedding,
      jobEmbedding
    );

    return NextResponse.json({ report });
  } catch (error) {
    console.error('Skill gap error:', error);
    return NextResponse.json({ error: 'Failed to analyze skill gap' }, { status: 500 });
  }
}
