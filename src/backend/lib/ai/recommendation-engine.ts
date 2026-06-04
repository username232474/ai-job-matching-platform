import { neon } from '@neondatabase/serverless';
import { semanticSearch } from '../search/semantic-search';
import { behavioralLearning } from './behavioral-learning';

const sql = neon(process.env.DATABASE_URL!);

export interface RecommendationResult {
  job: any;
  matchScore: number;
  matchReasons: string[];
  missingSkills: string[];
  strongSkills: string[];
  confidence: 'high' | 'medium' | 'low';
}

export class RecommendationEngine {
  async getRecommendationsForUser(
    userId: string,
    limit: number = 10
  ): Promise<RecommendationResult[]> {
    try {
      // Get user's profile embedding
      const profileResult = await sql`
        SELECT "profileEmbedding"
        FROM job_seeker_profiles
        WHERE "userId" = ${userId}
        LIMIT 1
      `;

      if (!profileResult.length || !profileResult[0].profileEmbedding) {
        return [];
      }

      const profileEmbedding = profileResult[0].profileEmbedding;

      // Get user's skills
      const skillsResult = await sql`
        SELECT s.name, js.proficiency
        FROM job_seeker_skills js
        JOIN skills s ON js."skillId" = s.id
        WHERE js."jobSeekerId" = ${userId}
      `;
      const userSkills = skillsResult.map((s: any) => s.name);

      // Search for similar jobs using semantic search
      const searchResults = await semanticSearch.searchJobs(
        profileEmbedding,
        limit * 2, // Get more results to filter
        0.4 // Lower threshold for more candidates
      );

      // Get jobs user has already interacted with
      const interactedJobs = await sql`
        SELECT DISTINCT "jobId"
        FROM recommendation_events
        WHERE "userId" = ${userId}
      `;
      const interactedJobIds = new Set(interactedJobs.map((j: any) => j.jobId));

      // Filter and enhance results
      const recommendations: RecommendationResult[] = [];

      for (const result of searchResults) {
        // Skip jobs user has already interacted with
        if (interactedJobIds.has(result.job.id)) {
          continue;
        }

        // Get job skills
        const jobSkillsResult = await sql`
          SELECT s.name, js.importance
          FROM job_skills js
          JOIN skills s ON js."skillId" = s.id
          WHERE js."jobId" = ${result.job.id}
        `;
        const jobSkills = jobSkillsResult.map((s: any) => s.name);

        // Calculate skill match
        const { matchReasons, missingSkills, strongSkills } = this.analyzeSkillMatch(
          userSkills,
          jobSkills
        );

        // Adjust score based on behavior
        const adjustedScore = await behavioralLearning.adjustRankingBasedOnBehavior(
          result.similarity,
          userId,
          result.job.id
        );

        // Determine confidence level
        const confidence = this.determineConfidence(adjustedScore, matchReasons.length);

        recommendations.push({
          job: result.job,
          matchScore: adjustedScore,
          matchReasons,
          missingSkills,
          strongSkills,
          confidence,
        });

        if (recommendations.length >= limit) {
          break;
        }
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
      if (userSkills.includes(skill)) {
        strongSkills.push(skill);
        matchReasons.push(`You have ${skill} experience`);
      } else {
        missingSkills.push(skill);
      }
    }

    if (strongSkills.length > 0) {
      matchReasons.push(`${strongSkills.length} skills match your profile`);
    }

    if (missingSkills.length === 0) {
      matchReasons.push('All required skills match');
    }

    return { matchReasons, missingSkills, strongSkills };
  }

  private determineConfidence(score: number, matchReasons: number): 'high' | 'medium' | 'low' {
    if (score > 0.8 && matchReasons >= 3) {
      return 'high';
    } else if (score > 0.6 && matchReasons >= 2) {
      return 'medium';
    }
    return 'low';
  }

  async getCandidatesForJob(
    jobId: string,
    limit: number = 10
  ): Promise<any[]> {
    try {
      // Get job embedding
      const jobResult = await sql`
        SELECT "jobEmbedding"
        FROM jobs
        WHERE id = ${jobId}
        LIMIT 1
      `;

      if (!jobResult.length || !jobResult[0].jobEmbedding) {
        return [];
      }

      const jobEmbedding = jobResult[0].jobEmbedding;

      // Search for similar candidates
      const candidates = await semanticSearch.searchCandidates(
        jobEmbedding,
        limit,
        0.4
      );

      return candidates;
    } catch (error) {
      console.error('Error getting candidates for job:', error);
      return [];
    }
  }
}

export const recommendationEngine = new RecommendationEngine();
