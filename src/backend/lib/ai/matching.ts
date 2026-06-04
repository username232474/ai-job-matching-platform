import { embeddings } from './embeddings';

export interface MatchResult {
  score: number;
  matched: string[];
  missing: string[];
  partial: string[];
  tips: string[];
}

export async function calculateMatch(
  userSkills: string[],
  jobSkills: string[],
  userExp: number = 0,
  jobExp: number = 0
): Promise<MatchResult> {
  if (jobSkills.length === 0) {
    return { score: 0, matched: [], missing: [], partial: [], tips: [] };
  }

  const allSkills = [...new Set([...userSkills, ...jobSkills])];
  const vectors: Record<string, number[]> = {};
  
  for (const skill of allSkills) {
    vectors[skill.toLowerCase()] = await embeddings.generate(skill);
  }

  let totalScore = 0;
  const matched: string[] = [];
  const missing: string[] = [];
  const partial: string[] = [];

  for (const jobSkill of jobSkills) {
    const jobVec = vectors[jobSkill.toLowerCase()];
    if (!jobVec) continue;

    let bestMatch = { name: '', sim: 0 };
    for (const userSkill of userSkills) {
      const userVec = vectors[userSkill.toLowerCase()];
      if (userVec) {
        const sim = cosineSimilarity(jobVec, userVec);
        if (sim > bestMatch.sim) {
          bestMatch = { name: userSkill, sim };
        }
      }
    }

    if (bestMatch.sim > 0.75) {
      matched.push(jobSkill);
      totalScore += 1;
    } else if (bestMatch.sim > 0.5) {
      partial.push(jobSkill);
      totalScore += 0.5;
    } else {
      missing.push(jobSkill);
    }
  }

  let score = (totalScore / jobSkills.length) * 100;
  
  if (userExp > 0 && jobExp > 0) {
    const expRatio = Math.min(userExp / jobExp, 1);
    score = score * (0.7 + 0.3 * expRatio);
  }

  const tips = missing.map(s => `Learn ${s} through online courses`);

  return { score: Math.round(score), matched, missing, partial, tips };
}

function cosineSimilarity(a: number[], b: number[]): number {
  let dot = 0, magA = 0, magB = 0;
  for (let i = 0; i < a.length; i++) {
    dot += a[i] * b[i];
    magA += a[i] * a[i];
    magB += b[i] * b[i];
  }
  return dot / (Math.sqrt(magA) * Math.sqrt(magB));
}
