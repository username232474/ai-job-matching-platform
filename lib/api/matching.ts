import type { SkillGapReport } from '@/lib/types/jobs';
import { getMockSkillGap } from '@/lib/mock/jobs';

export async function fetchMatchScore(jobId: string): Promise<number> {
  try {
    const res = await fetch(`/api/matching/score?jobId=${jobId}`, { credentials: 'include' });
    if (res.ok) {
      const data = await res.json();
      return data.matchScore ?? data.score ?? 0;
    }
  } catch {
    /* fallback */
  }
  return getMockSkillGap(jobId).matchScore;
}

export async function fetchSkillGap(jobId: string): Promise<SkillGapReport> {
  try {
    const res = await fetch(`/api/matching/skill-gap?jobId=${jobId}`, { credentials: 'include' });
    if (res.ok) {
      const data = await res.json();
      return data.report ?? data;
    }
  } catch {
    /* fallback */
  }
  return getMockSkillGap(jobId);
}
