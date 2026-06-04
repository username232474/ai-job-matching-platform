import type { SkillGapReport } from '@shared/types/jobs';

function pseudoScore(jobId: string): number {
  let h = 0;
  for (let i = 0; i < jobId.length; i++) h = (h * 31 + jobId.charCodeAt(i)) >>> 0;
  return 40 + (h % 51); // 40..90
}

export function getMockSkillGap(jobId: string): SkillGapReport {
  const matchScore = pseudoScore(jobId);
  return {
    jobId,
    matchScore,
    matched: [],
    partial: [],
    missing: [],
    estimatedWeeksToClose: Math.max(2, Math.round((100 - matchScore) / 10)),
  };
}
