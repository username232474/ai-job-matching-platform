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
    const res = await fetch(`/api/skill-gap?jobId=${encodeURIComponent(jobId)}`, {
      credentials: 'include',
    });
    if (res.ok) {
      const data = await res.json();
      const a = data.analysis;
      if (a) {
        return {
          jobId,
          matchScore: Math.round((a.overallMatchScore ?? 0) * 100),
          matched: (a.strongSkills ?? []).map((skill: string) => ({
            skill,
            status: 'matched' as const,
          })),
          partial: (a.partialSkills ?? []).map((skill: string) => ({
            skill,
            status: 'partial' as const,
          })),
          missing: (a.missingSkills ?? []).map((skill: string) => ({
            skill,
            status: 'missing' as const,
          })),
        };
      }
      return data.report ?? data;
    }
  } catch {
    /* fallback */
  }
  return getMockSkillGap(jobId);
}
