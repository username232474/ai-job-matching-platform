import { getJobSkills, getProfileEmbedding, getUserSkills } from '@backend/lib/jobs/service';
import { embeddingFromJson } from '@backend/lib/matching/embeddings';
import { cosineSimilarity, toMatchScore } from '@backend/lib/matching/similarity';
import { getBehavioralScore } from '@backend/lib/search/behavioral';

export interface JobMatchExplanation {
  matchScore: number;
  primaryReason: string;
  matchingSkills: string[];
  missingSkills: string[];
  confidence: 'high' | 'medium' | 'low';
}

function skillOverlap(
  userSkills: { name: string }[],
  jobSkillNames: string[]
): { matching: string[]; missing: string[] } {
  const userLower = userSkills.map((s) => s.name.toLowerCase());
  const matching: string[] = [];
  const missing: string[] = [];

  for (const skill of jobSkillNames) {
    const skillLower = skill.toLowerCase();
    const matched = userLower.some((u) => u.includes(skillLower) || skillLower.includes(u));
    if (matched) matching.push(skill);
    else missing.push(skill);
  }

  return { matching, missing };
}

function buildExplanation(
  matchScore: number,
  matchingSkills: string[],
  missingSkills: string[],
  behavioralScore: number
): JobMatchExplanation {
  let primaryReason = '';
  let confidence: 'high' | 'medium' | 'low' = 'low';

  if (matchScore >= 85) {
    primaryReason = 'Excellent match based on your skills and experience';
    confidence = 'high';
  } else if (matchScore >= 70) {
    primaryReason = 'Strong alignment with your profile';
    confidence = 'high';
  } else if (matchScore >= 55) {
    primaryReason = 'Good fit with some skill development needed';
    confidence = 'medium';
  } else if (matchScore >= 40) {
    primaryReason = 'Partial match — worth exploring if you want to grow';
    confidence = 'medium';
  } else {
    primaryReason = 'Limited overlap — consider building key skills first';
    confidence = 'low';
  }

  if (behavioralScore > 0.5) {
    primaryReason += ' (informed by your activity)';
  }

  if (matchingSkills.length > 0 && matchScore < 70) {
    primaryReason = `${matchingSkills.slice(0, 2).join(', ')} align with this role`;
  }

  return {
    matchScore,
    primaryReason,
    matchingSkills,
    missingSkills: missingSkills.slice(0, 5),
    confidence,
  };
}

/** Compute match score + explainability for one job and user. */
export async function explainJobMatch(
  userId: string,
  jobRow: Record<string, unknown>
): Promise<JobMatchExplanation | null> {
  const jobId = String(jobRow.id);
  const skills = await getJobSkills(jobId);
  const jobSkillNames = skills.map((s) => s.name);
  const userSkills = await getUserSkills(userId);
  const { matching, missing } = skillOverlap(userSkills, jobSkillNames);

  let semanticScore = 0;
  const profileEmbedding = await getProfileEmbedding(userId);
  const jobEmbRaw = jobRow.jobEmbedding ?? jobRow.job_embedding;
  if (profileEmbedding && jobEmbRaw) {
    const jobEmb = embeddingFromJson(String(jobEmbRaw));
    if (jobEmb) semanticScore = cosineSimilarity(profileEmbedding, jobEmb);
  }

  // Skill overlap contributes when embeddings are missing
  const skillScore =
    jobSkillNames.length > 0 ? matching.length / jobSkillNames.length : 0;
  const blendedSemantic = semanticScore > 0 ? semanticScore : skillScore * 0.85;

  const behavioralScore = await getBehavioralScore(userId, jobId);
  const hybrid = blendedSemantic * 0.7 + behavioralScore * 0.3;
  const matchScore = toMatchScore(hybrid);

  return buildExplanation(matchScore, matching, missing, behavioralScore);
}
