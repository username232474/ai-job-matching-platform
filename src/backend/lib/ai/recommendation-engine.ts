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
  async getRecommendationsForUser(userId: string, limit = 10): Promise<RecommendationResult[]> {
    try {
      const profileResult = await sql`
        SELECT profile_embedding FROM job_seeker_profiles WHERE user_id = ${userId} LIMIT 1
      `;
      if (!profileResult.length || !profileResult[0].profile_embedding) return [];

      const profileEmbedding = profileResult[0].profile_embedding;

      const skillsResult = await sql`
        SELECT s.name FROM user_skills us
        JOIN skills s ON s.id = us.skill_id
        WHERE us.user_id = ${userId}
      `.catch(() => []);
      const userSkills = skillsResult.map((s: any) => s.name as string);

      const searchResults = await semanticSearch.searchJobs(profileEmbedding, limit * 2, 0.4);

      const interactedJobs = await sql`
        SELECT DISTINCT job_id FROM recommendation_events WHERE user_id = ${userId}
      `.catch(() => []);
      const interactedJobIds = new Set(interactedJobs.map((j: any) => String(j.job_id)));

      const recommendations: RecommendationResult[] = [];

      for (const result of searchResults) {
        if (interactedJobIds.has(String(result.job.id))) continue;

        const jobSkillsResult = await sql`
          SELECT s.name FROM job_skills js
          JOIN skills s ON s.id = js.skill_id
          WHERE js.job_id = ${result.job.id}
        `.catch(() => []);
        const jobSkills = jobSkillsResult.map((s: any) => s.name as string);

        const { matchReasons, missingSkills, strongSkills } = this.analyzeSkillMatch(userSkills, jobSkills);
        const adjustedScore = await behavioralLearning.adjustRankingBasedOnBehavior(result.similarity, userId, String(result.job.id));
        const confidence = this.determineConfidence(adjustedScore, matchReasons.length);

        recommendations.push({ job: result.job, matchScore: adjustedScore, matchReasons, missingSkills, strongSkills, confidence });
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
      if (userSkills.includes(skill)) { strongSkills.push(skill); matchReasons.push(`You have ${skill} experience`); }
      else missingSkills.push(skill);
    }
    if (strongSkills.length > 0) matchReasons.push(`${strongSkills.length} skills match your profile`);
    if (missingSkills.length === 0) matchReasons.push('All required skills match');
    return { matchReasons, missingSkills, strongSkills };
  }

  private determineConfidence(score: number, matchReasons: number): 'high' | 'medium' | 'low' {
    if (score > 0.8 && matchReasons >= 3) return 'high';
    if (score > 0.6 && matchReasons >= 2) return 'medium';
    return 'low';
  }

  async getCandidatesForJob(jobId: string, limit = 10): Promise<any[]> {
    try {
      const jobResult = await sql`SELECT job_embedding FROM jobs WHERE id = ${jobId} LIMIT 1`;
      if (!jobResult.length || !jobResult[0].job_embedding) return [];
      return await semanticSearch.searchCandidates(jobResult[0].job_embedding, limit, 0.4);
    } catch (error) {
      console.error('Error getting candidates for job:', error);
      return [];
    }
  }
}

export const recommendationEngine = new RecommendationEngine();
