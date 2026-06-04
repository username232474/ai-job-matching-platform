import { neon } from '@neondatabase/serverless';

const sql = neon(process.env.DATABASE_URL!);

export interface CareerPath {
  currentLevel: string;
  nextLevel: string;
  timeline: string;
  requiredSkills: string[];
  salaryIncrease: string;
  marketDemand: 'high' | 'medium' | 'low';
}

export interface CareerRecommendation {
  role: string;
  matchScore: number;
  skillsToAcquire: string[];
  estimatedTimeline: string;
  salaryRange: string;
  companiesHiring: string[];
}

export class CareerIntelligenceService {
  async getCareerPath(userId: string): Promise<CareerPath[]> {
    try {
      // Get user's current profile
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

      // Define career progression paths
      const careerPaths: Record<string, CareerPath[]> = {
        junior: [
          {
            currentLevel: 'Junior Developer',
            nextLevel: 'Mid-Level Developer',
            timeline: '2-3 years',
            requiredSkills: ['System Design', 'Testing', 'CI/CD'],
            salaryIncrease: '30-50%',
            marketDemand: 'high',
          },
          {
            currentLevel: 'Junior Developer',
            nextLevel: 'Senior Developer',
            timeline: '4-6 years',
            requiredSkills: ['Architecture', 'Leadership', 'Mentoring'],
            salaryIncrease: '60-80%',
            marketDemand: 'high',
          },
        ],
        mid: [
          {
            currentLevel: 'Mid-Level Developer',
            nextLevel: 'Senior Developer',
            timeline: '2-3 years',
            requiredSkills: ['Architecture', 'Performance Optimization', 'Team Leadership'],
            salaryIncrease: '40-60%',
            marketDemand: 'high',
          },
          {
            currentLevel: 'Mid-Level Developer',
            nextLevel: 'Tech Lead',
            timeline: '3-5 years',
            requiredSkills: ['System Architecture', 'Project Management', 'Strategic Planning'],
            salaryIncrease: '50-70%',
            marketDemand: 'medium',
          },
        ],
        senior: [
          {
            currentLevel: 'Senior Developer',
            nextLevel: 'Tech Lead',
            timeline: '1-2 years',
            requiredSkills: ['Team Management', 'Architecture Decisions', 'Technical Strategy'],
            salaryIncrease: '20-40%',
            marketDemand: 'high',
          },
          {
            currentLevel: 'Senior Developer',
            nextLevel: 'Engineering Manager',
            timeline: '2-4 years',
            requiredSkills: ['People Management', 'Budget Planning', 'Organizational Design'],
            salaryIncrease: '30-50%',
            marketDemand: 'medium',
          },
        ],
      };

      const levelKey = this.mapExperienceLevel(profile.experienceLevel);
      return careerPaths[levelKey] || [];
    } catch (error) {
      console.error('Error getting career path:', error);
      return [];
    }
  }

  private mapExperienceLevel(level: string): string {
    const levelMap: Record<string, string> = {
      entry: 'junior',
      junior: 'junior',
      mid: 'mid',
      mid_level: 'mid',
      senior: 'senior',
      lead: 'senior',
      principal: 'senior',
    };
    return levelMap[level.toLowerCase()] || 'junior';
  }

  async getCareerRecommendations(userId: string): Promise<CareerRecommendation[]> {
    try {
      // Get user's skills
      const userSkills = await sql`
        SELECT s.name, js.proficiency
        FROM job_seeker_skills js
        JOIN skills s ON js."skillId" = s.id
        WHERE js."jobSeekerId" = ${userId}
      `;
      const skillNames = userSkills.map((s: any) => s.name);

      // Get market data from job postings
      const jobMarketData = await sql`
        SELECT 
          j."experienceLevel",
          j."jobType",
          COUNT(*) as jobCount,
          AVG(j."salaryMin") as avgMinSalary,
          AVG(j."salaryMax") as avgMaxSalary
        FROM jobs j
        WHERE j."isActive" = true
        GROUP BY j."experienceLevel", j."jobType"
        ORDER BY jobCount DESC
        LIMIT 10
      `;

      const recommendations: CareerRecommendation[] = [];

      for (const marketData of jobMarketData) {
        const role = `${marketData.experienceLevel} ${marketData.jobType}`;
        const matchScore = this.calculateRoleMatch(skillNames, marketData);

        if (matchScore > 0.4) {
          recommendations.push({
            role,
            matchScore,
            skillsToAcquire: this.identifyMissingSkills(skillNames, marketData),
            estimatedTimeline: this.estimateTimeline(marketData.experienceLevel),
            salaryRange: `$${Math.round(marketData.avgMinSalary || 0)}k - $${Math.round(marketData.avgMaxSalary || 0)}k`,
            companiesHiring: await this.getCompaniesForRole(marketData.experienceLevel, marketData.jobType),
          });
        }
      }

      return recommendations.sort((a, b) => b.matchScore - a.matchScore).slice(0, 5);
    } catch (error) {
      console.error('Error getting career recommendations:', error);
      return [];
    }
  }

  private calculateRoleMatch(userSkills: string[], marketData: any): number {
    // Simplified matching - in production use embeddings
    const requiredSkills = this.getRequiredSkillsForLevel(marketData.experienceLevel);
    const matchedSkills = userSkills.filter((skill) =>
      requiredSkills.some((rs) => rs.toLowerCase().includes(skill.toLowerCase()))
    );
    return matchedSkills.length / Math.max(requiredSkills.length, 1);
  }

  private getRequiredSkillsForLevel(level: string): string[] {
    const skillMap: Record<string, string[]> = {
      entry: ['JavaScript', 'Python', 'HTML', 'CSS'],
      junior: ['JavaScript', 'TypeScript', 'React', 'Node.js', 'Git'],
      mid: ['System Design', 'Testing', 'CI/CD', 'Database', 'API Design'],
      senior: ['Architecture', 'Leadership', 'Performance', 'Security', 'Scalability'],
      lead: ['Team Management', 'Architecture', 'Strategic Planning', 'Mentoring'],
    };
    return skillMap[level.toLowerCase()] || skillMap.junior;
  }

  private identifyMissingSkills(userSkills: string[], marketData: any): string[] {
    const requiredSkills = this.getRequiredSkillsForLevel(marketData.experienceLevel);
    return requiredSkills.filter(
      (skill) =>
        !userSkills.some((us) =>
          skill.toLowerCase().includes(us.toLowerCase()) ||
          us.toLowerCase().includes(skill.toLowerCase())
        )
    );
  }

  private estimateTimeline(level: string): string {
    const timelines: Record<string, string> = {
      entry: '0-1 years',
      junior: '1-3 years',
      mid: '3-5 years',
      senior: '5-8 years',
      lead: '8+ years',
    };
    return timelines[level.toLowerCase()] || '2-4 years';
  }

  private async getCompaniesForRole(level: string, type: string): Promise<string[]> {
    try {
      const companies = await sql`
        SELECT DISTINCT u.name
        FROM jobs j
        LEFT JOIN users u ON j."employerId" = u.id
        WHERE j."experienceLevel" = ${level}
          AND j."jobType" = ${type}
          AND j."isActive" = true
        LIMIT 5
      `;
      return companies.map((c: any) => c.name);
    } catch (error) {
      return [];
    }
  }

  async getMarketIntelligence(skill?: string): Promise<any> {
    try {
      let query = `
        SELECT 
          s.name as skill,
          COUNT(js."skillId") as demand,
          AVG(j."salaryMin") as avgSalary
        FROM job_skills js
        JOIN skills s ON js."skillId" = s.id
        JOIN jobs j ON js."jobId" = j.id
        WHERE j."isActive" = true
      `;

      if (skill) {
        query += ` AND s.name ILIKE ${`%${skill}%`}`;
      }

      query += `
        GROUP BY s.name
        ORDER BY demand DESC
        LIMIT 20
      `;

      const results = await sql.query(query);
      return results;
    } catch (error) {
      console.error('Error getting market intelligence:', error);
      return [];
    }
  }
}

export const careerIntelligence = new CareerIntelligenceService();
