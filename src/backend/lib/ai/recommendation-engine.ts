import { sql } from '@backend/lib/db/client';
import { semanticSearch } from '../search/semantic-search';
import { behavioralLearning } from './behavioral-learning';
import { embeddingFromJson } from '@backend/lib/matching/embeddings';
import { toMatchScore } from '@backend/lib/matching/similarity';

export interface RecommendationResult {
  job: Record<string, unknown>;
  matchScore: number;
  matchReasons: string[];
  missingSkills: string[];
  strongSkills: string[];
  confidence: 'high' | 'medium' | 'low';
}

// ─── Collaborative filtering helpers ────────────────────────────────────────

/**
 * Find job IDs that users with similar profiles applied to.
 * "Users like you applied here" — Layer 3 from the blueprint.
 */
async function getCollaborativeJobIds(userId: string, limit = 20): Promise<string[]> {
  try {
    // Get skills of the target user
    const userSkillRows = await sql`
      SELECT js."skillId"
      FROM job_seeker_skills js
      JOIN job_seeker_profiles jsp ON jsp.id = js."jobSeekerId"
      WHERE jsp."userId" = ${userId}
    `.catch(() => []);

    if (userSkillRows.length === 0) return [];
    const skillIds = userSkillRows.map(r => String(r.skillId));

    // Find users who share at least 2 of those skills (similar profiles)
    const similarUsers = await sql`
      SELECT DISTINCT jsp."userId", COUNT(js."skillId") AS shared_skills
      FROM job_seeker_skills js
      JOIN job_seeker_profiles jsp ON jsp.id = js."jobSeekerId"
      WHERE js."skillId" = ANY(${skillIds})
        AND jsp."userId" != ${userId}
      GROUP BY jsp."userId"
      HAVING COUNT(js."skillId") >= 2
      ORDER BY shared_skills DESC
      LIMIT 30
    `.catch(() => []);

    if (similarUsers.length === 0) return [];
    const similarUserIds = similarUsers.map(r => String(r['userId']));

    // Get jobs those similar users applied to (collaborative signal)
    const collaborativeJobs = await sql`
      SELECT DISTINCT a."jobId", COUNT(*) AS apply_count
      FROM applications a
      WHERE a."jobSeekerId" = ANY(${similarUserIds})
      GROUP BY a."jobId"
      ORDER BY apply_count DESC
      LIMIT ${limit}
    `.catch(() => []);

    return collaborativeJobs.map(r => String(r['jobId']));
  } catch {
    return [];
  }
}

/**
 * Boost scores for jobs that similar users applied to.
 * Returns a map of jobId → collaborative boost (0–0.15).
 */
async function getCollaborativeBoosts(
  userId: string,
  jobIds: string[]
): Promise<Map<string, number>> {
  const boostMap = new Map<string, number>();
  if (jobIds.length === 0) return boostMap;

  const collaborativeIds = await getCollaborativeJobIds(userId, 50);
  const collaborativeSet = new Set(collaborativeIds);

  for (const jobId of jobIds) {
    if (collaborativeSet.has(jobId)) {
      // Jobs popular among similar users get a small boost
      const rank = collaborativeIds.indexOf(jobId);
      const boost = rank < 10 ? 0.12 : rank < 25 ? 0.07 : 0.04;
      boostMap.set(jobId, boost);
    }
  }
  return boostMap;
}

export class RecommendationEngine {
  async getRecommendationsForUser(userId: string, limit = 10): Promise<RecommendationResult[]> {
    try {
      // Get profile embedding (camelCase column)
      const profileRows = await sql`
        SELECT "profileEmbedding" FROM job_seeker_profiles WHERE "userId" = ${userId} LIMIT 1
      `;
      const profileEmbeddingRaw = profileRows[0]?.profileEmbedding;
      const profileEmbedding = profileEmbeddingRaw
        ? (Array.isArray(profileEmbeddingRaw)
            ? profileEmbeddingRaw
            : embeddingFromJson(String(profileEmbeddingRaw)))
        : null;

      // Get user skills via canonical query (uses job_seeker_skills + job_seeker_profiles)
      const { getUserSkillNames } = await import('@backend/lib/skills/queries');
      const userSkills = (await getUserSkillNames(userId)).map((s) => s.toLowerCase());

      // Search by embedding if available, else latest jobs
      const searchResults = await semanticSearch.searchJobs(profileEmbedding, limit * 2, 0.35);

      // Filter out already-interacted jobs
      const interactedIds = new Set(
        await behavioralLearning.getRecentlyInteractedJobIds(userId)
      );

      const recommendations: RecommendationResult[] = [];

      // Pre-compute collaborative boosts for all candidate job IDs
      const candidateJobIds = searchResults.map(r => String(r.job.id));
      const collaborativeBoosts = await getCollaborativeBoosts(userId, candidateJobIds);

      for (const result of searchResults) {
        const jobId = String(result.job.id);
        if (interactedIds.has(jobId)) continue;

        // Get job skills (camelCase)
        const jobSkillRows = await sql`
          SELECT s.name FROM job_skills js
          JOIN skills s ON s.id = js."skillId"
          WHERE js."jobId" = ${jobId}
        `.catch(() => []);
        const jobSkills = jobSkillRows.map((s) => String(s.name).toLowerCase());

        const { matchReasons, missingSkills, strongSkills } =
          this.analyzeSkillMatch(userSkills, jobSkills);

        let adjustedScore = await behavioralLearning.adjustRankingBasedOnBehavior(
          result.similarity,
          userId,
          jobId
        );

        // Apply collaborative boost ("users like you applied here")
        const collaborativeBoost = collaborativeBoosts.get(jobId) ?? 0;
        if (collaborativeBoost > 0) {
          adjustedScore = Math.min(1, adjustedScore + collaborativeBoost);
          matchReasons.push('Popular among candidates with similar skills');
        }

        const confidence = this.determineConfidence(adjustedScore, matchReasons.length);

        recommendations.push({
          job: result.job,
          matchScore: toMatchScore(adjustedScore),
          matchReasons,
          missingSkills,
          strongSkills,
          confidence,
        });

        if (recommendations.length >= limit) break;
      }

      return recommendations.sort((a, b) => b.matchScore - a.matchScore);
    } catch (error) {
      console.error('Error getting recommendations:', error);
      return [];
    }
  }

  private analyzeSkillMatch(userSkills: string[], jobSkills: string[]) {
    const matchReasons: string[] = [];
    const missingSkills: string[] = [];
    const strongSkills: string[] = [];

    for (const skill of jobSkills) {
      // Exact match or synonym check
      const matched = userSkills.some(
        (us) => us === skill || us.includes(skill) || skill.includes(us)
      );
      if (matched) {
        strongSkills.push(skill);
      } else {
        missingSkills.push(skill);
      }
    }

    if (strongSkills.length > 0) {
      matchReasons.push(`${strongSkills.length} of ${jobSkills.length} required skills match`);
      if (strongSkills.length >= 3) {
        matchReasons.push(`Strong match on: ${strongSkills.slice(0, 3).join(', ')}`);
      }
    }
    if (missingSkills.length === 0 && jobSkills.length > 0) {
      matchReasons.push('All required skills match your profile');
    }
    if (missingSkills.length > 0 && missingSkills.length <= 2) {
      matchReasons.push(`Only ${missingSkills.length} skill gap${missingSkills.length > 1 ? 's' : ''}`);
    }

    return { matchReasons, missingSkills, strongSkills };
  }

  private determineConfidence(
    score: number,
    matchReasonCount: number
  ): 'high' | 'medium' | 'low' {
    if (score > 0.75 && matchReasonCount >= 2) return 'high';
    if (score > 0.55 && matchReasonCount >= 1) return 'medium';
    return 'low';
  }

  async getCandidatesForJob(jobId: string, limit = 10): Promise<Record<string, unknown>[]> {
    try {
      const jobRows = await sql`SELECT "jobEmbedding" FROM jobs WHERE id = ${jobId} LIMIT 1`;
      const embRaw = jobRows[0]?.jobEmbedding;
      const embedding = embRaw
        ? (Array.isArray(embRaw) ? embRaw : embeddingFromJson(String(embRaw)))
        : null;
      return await semanticSearch.searchCandidates(embedding, limit, 0.35);
    } catch (error) {
      console.error('Error getting candidates for job:', error);
      return [];
    }
  }
}

export const recommendationEngine = new RecommendationEngine();
export { getCollaborativeJobIds };
