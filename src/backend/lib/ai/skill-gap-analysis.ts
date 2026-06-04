import { neon } from '@neondatabase/serverless';

const sql = neon(process.env.DATABASE_URL!);

export interface SkillGapResult {
  missingSkills: string[];
  partialSkills: string[];
  strongSkills: string[];
  skillScores: Record<string, number>;
  overallMatchScore: number;
  recommendations: string[];
}

export class SkillGapAnalysisService {
  async analyzeSkillGap(userId: string, jobId: string): Promise<SkillGapResult> {
    try {
      // Get user's skills with proficiency
      const userSkillsResult = await sql`
        SELECT s.name, js.proficiency, js."yearsOfExperience"
        FROM job_seeker_skills js
        JOIN skills s ON js."skillId" = s.id
        WHERE js."jobSeekerId" = ${userId}
      `;
      const userSkills = userSkillsResult.map((s: any) => ({
        name: s.name,
        proficiency: s.proficiency || 'beginner',
        years: s.yearsOfExperience || 0,
      }));

      // Get job's required skills with importance
      const jobSkillsResult = await sql`
        SELECT s.name, js.importance
        FROM job_skills js
        JOIN skills s ON js."skillId" = s.id
        WHERE js."jobId" = ${jobId}
      `;
      const jobSkills = jobSkillsResult.map((s: any) => ({
        name: s.name,
        importance: s.importance || 'required',
      }));

      // Analyze skill gaps
      const skillScores: Record<string, number> = {};
      const missingSkills: string[] = [];
      const partialSkills: string[] = [];
      const strongSkills: string[] = [];

      for (const jobSkill of jobSkills) {
        const userSkill = userSkills.find((us) => us.name === jobSkill.name);

        if (!userSkill) {
          missingSkills.push(jobSkill.name);
          skillScores[jobSkill.name] = 0;
        } else {
          const score = this.calculateSkillScore(userSkill, jobSkill);
          skillScores[jobSkill.name] = score;

          if (score >= 0.8) {
            strongSkills.push(jobSkill.name);
          } else if (score >= 0.5) {
            partialSkills.push(jobSkill.name);
          } else {
            missingSkills.push(jobSkill.name);
          }
        }
      }

      // Calculate overall match score
      const totalSkills = jobSkills.length;
      const matchedSkills = strongSkills.length + partialSkills.length * 0.5;
      const overallMatchScore = totalSkills > 0 ? matchedSkills / totalSkills : 0;

      // Generate recommendations
      const recommendations = this.generateRecommendations(
        missingSkills,
        partialSkills,
        overallMatchScore
      );

      return {
        missingSkills,
        partialSkills,
        strongSkills,
        skillScores,
        overallMatchScore,
        recommendations,
      };
    } catch (error) {
      console.error('Error analyzing skill gap:', error);
      throw error;
    }
  }

  private calculateSkillScore(userSkill: any, jobSkill: any): number {
    let score = 0;

    // Base score for having the skill
    score += 0.5;

    // Add points for proficiency
    const proficiencyScores: Record<string, number> = {
      beginner: 0.1,
      intermediate: 0.3,
      advanced: 0.4,
      expert: 0.5,
    };
    score += proficiencyScores[userSkill.proficiency] || 0.2;

    // Add points for years of experience (capped at 5 years)
    const yearsScore = Math.min(userSkill.years / 5, 1) * 0.2;
    score += yearsScore;

    // Adjust based on job skill importance
    if (jobSkill.importance === 'required') {
      score *= 1.2;
    } else if (jobSkill.importance === 'preferred') {
      score *= 1.0;
    } else {
      score *= 0.8;
    }

    return Math.min(1, score);
  }

  private generateRecommendations(
    missingSkills: string[],
    partialSkills: string[],
    overallScore: number
  ): string[] {
    const recommendations: string[] = [];

    if (missingSkills.length > 0) {
      recommendations.push(
        `Focus on learning: ${missingSkills.slice(0, 3).join(', ')}`
      );
    }

    if (partialSkills.length > 0) {
      recommendations.push(
        `Improve your proficiency in: ${partialSkills.slice(0, 3).join(', ')}`
      );
    }

    if (overallScore < 0.5) {
      recommendations.push('Consider gaining more experience in related roles');
    } else if (overallScore < 0.7) {
      recommendations.push('You have a good foundation, focus on advanced skills');
    } else {
      recommendations.push('You have strong matching skills, consider leadership roles');
    }

    return recommendations;
  }

  async getCareerPathRecommendations(userId: string): Promise<any[]> {
    try {
      // Get user's current skills and experience
      const userProfile = await sql`
        SELECT p."experienceLevel", p."jobType", p."workMode"
        FROM job_seeker_profiles p
        WHERE p."userId" = ${userId}
        LIMIT 1
      `;

      if (!userProfile.length) {
        return [];
      }

      const profile = userProfile[0];

      // Get user's skills
      const userSkills = await sql`
        SELECT s.name
        FROM job_seeker_skills js
        JOIN skills s ON js."skillId" = s.id
        WHERE js."jobSeekerId" = ${userId}
      `;
      const skillNames = userSkills.map((s: any) => s.name);

      // Find jobs that match user's skills but are at higher levels
      const nextLevelJobs = await sql`
        SELECT j.*, u.name as company
        FROM jobs j
        LEFT JOIN users u ON j."employerId" = u.id
        WHERE j."isActive" = true
          AND j."experienceLevel" != ${profile.experienceLevel}
        LIMIT 10
      `;

      // Filter and rank based on skill match
      const recommendations = nextLevelJobs
        .map((job: any) => ({
          job,
          matchScore: this.calculateCareerMatch(skillNames, job),
        }))
        .filter((rec) => rec.matchScore > 0.5)
        .sort((a, b) => b.matchScore - a.matchScore)
        .slice(0, 5);

      return recommendations;
    } catch (error) {
      console.error('Error getting career path recommendations:', error);
      return [];
    }
  }

  private calculateCareerMatch(userSkills: string[], job: any): number {
    // This is a simplified version - in production, use embeddings
    const jobSkills = job.description?.toLowerCase().split(' ') || [];
    const matchCount = userSkills.filter((skill) =>
      jobSkills.some((js: string) => js.includes(skill.toLowerCase()))
    ).length;

    return matchCount / Math.max(userSkills.length, 1);
  }
}

export const skillGapAnalysis = new SkillGapAnalysisService();
