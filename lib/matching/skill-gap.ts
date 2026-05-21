import type { SkillGapItem, SkillGapReport, SkillImportance } from '@/lib/types/jobs';
import { cosineSimilarity, toMatchScore } from './similarity';
import { generateEmbedding } from './embeddings';

interface JobSkillRow {
  name: string;
  importance: string;
}

interface UserSkillRow {
  name: string;
  proficiency: string;
}

function normalize(name: string): string {
  return name.toLowerCase().replace(/[^a-z0-9+#]/g, '');
}

function namesMatch(a: string, b: string): boolean {
  const na = normalize(a);
  const nb = normalize(b);
  return na === nb || na.includes(nb) || nb.includes(na);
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

  const userNames = userSkills.map((s) => s.name);

  for (const req of jobSkills) {
    const importance = (req.importance || 'nice-to-have') as SkillImportance;
    const direct = userNames.find((u) => namesMatch(u, req.name));

    if (direct) {
      matched.push({ skill: req.name, status: 'matched', importance });
      continue;
    }

    let isPartial = false;
    if (userSkills.length > 0) {
      try {
        const reqEmb = await generateEmbedding(req.name);
        for (const us of userSkills) {
          const userEmb = await generateEmbedding(us.name);
          if (cosineSimilarity(reqEmb, userEmb) >= 0.72) {
            partial.push({ skill: req.name, status: 'partial', importance });
            isPartial = true;
            break;
          }
        }
      } catch {
        /* semantic check optional */
      }
    }

    if (!isPartial) {
      missing.push({ skill: req.name, status: 'missing', importance });
    }
  }

  let matchScore = 50;
  if (profileEmbedding && jobEmbedding) {
    matchScore = toMatchScore(cosineSimilarity(profileEmbedding, jobEmbedding));
  } else if (jobSkills.length > 0) {
    const ratio = matched.length / jobSkills.length;
    matchScore = Math.round(ratio * 70 + (partial.length / jobSkills.length) * 20);
  }

  const estimatedWeeksToClose = Math.max(2, missing.length * 2 + partial.length);

  return {
    jobId,
    matchScore,
    matched,
    partial,
    missing,
    estimatedWeeksToClose,
  };
}
