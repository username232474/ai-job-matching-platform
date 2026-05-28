import type { SkillGapItem, SkillGapReport, SkillImportance } from '@/lib/types/jobs';
import { cosineSimilarity, toMatchScore } from '@/lib/matching/similarity';

interface JobSkillRow {
  name: string;
  importance: string;
}

interface UserSkillRow {
  name: string;
  proficiency: string;
}

export async function buildSkillGapReport(
  jobId: string,
  jobSkills: JobSkillRow[],
  userSkills: UserSkillRow[],
  profileEmbedding: number[] | null,
  jobEmbedding: number[] | null
): Promise<SkillGapReport> {
  const matched: SkillGapItem[] = [];
  const partial: SkillGapItem[] = [];
  const missing: SkillGapItem[] = [];

  for (const req of jobSkills) {
    const importance = (req.importance || 'nice-to-have') as SkillImportance;
    const reqLower = req.name.toLowerCase();

    // Check for exact match (case-insensitive)
    const exactMatch = userSkills.find(
      (u) => u.name.toLowerCase() === reqLower
    );

    if (exactMatch) {
      matched.push({ skill: req.name, status: 'matched', importance });
      continue;
    }

    // Check for partial match: one name contains the other (case-insensitive)
    const partialMatch = userSkills.find((u) => {
      const uLower = u.name.toLowerCase();
      return uLower.includes(reqLower) || reqLower.includes(uLower);
    });

    if (partialMatch) {
      partial.push({ skill: req.name, status: 'partial', importance });
    } else {
      missing.push({ skill: req.name, status: 'missing', importance });
    }
  }

  // Compute match score
  let matchScore: number;
  if (profileEmbedding && jobEmbedding) {
    matchScore = toMatchScore(cosineSimilarity(profileEmbedding, jobEmbedding));
  } else {
    matchScore = Math.round((matched.length / Math.max(jobSkills.length, 1)) * 100);
  }

  const estimatedWeeksToClose = missing.length * 2;

  return {
    jobId,
    matchScore,
    matched,
    partial,
    missing,
    estimatedWeeksToClose,
  };
}
