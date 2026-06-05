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
      const [userProfile] = await sql`
        SELECT experience_level, job_type, work_mode
        FROM job_seeker_profiles WHERE user_id = ${userId} LIMIT 1
      `.catch(() => [null]);
      if (!userProfile) return [];

      const careerPaths: Record<string, CareerPath[]> = {
        junior: [
          { currentLevel: 'Junior Developer', nextLevel: 'Mid-Level Developer', timeline: '2-3 years', requiredSkills: ['System Design', 'Testing', 'CI/CD'], salaryIncrease: '30-50%', marketDemand: 'high' },
          { currentLevel: 'Junior Developer', nextLevel: 'Senior Developer', timeline: '4-6 years', requiredSkills: ['Architecture', 'Leadership', 'Mentoring'], salaryIncrease: '60-80%', marketDemand: 'high' },
        ],
        mid: [
          { currentLevel: 'Mid-Level Developer', nextLevel: 'Senior Developer', timeline: '2-3 years', requiredSkills: ['Architecture', 'Performance Optimization', 'Team Leadership'], salaryIncrease: '40-60%', marketDemand: 'high' },
          { currentLevel: 'Mid-Level Developer', nextLevel: 'Tech Lead', timeline: '3-5 years', requiredSkills: ['System Architecture', 'Project Management', 'Strategic Planning'], salaryIncrease: '50-70%', marketDemand: 'medium' },
        ],
        senior: [
          { currentLevel: 'Senior Developer', nextLevel: 'Tech Lead', timeline: '1-2 years', requiredSkills: ['Team Management', 'Architecture Decisions', 'Technical Strategy'], salaryIncrease: '20-40%', marketDemand: 'high' },
          { currentLevel: 'Senior Developer', nextLevel: 'Engineering Manager', timeline: '2-4 years', requiredSkills: ['People Management', 'Budget Planning', 'Organizational Design'], salaryIncrease: '30-50%', marketDemand: 'medium' },
        ],
      };

      const levelKey = this.mapExperienceLevel(userProfile.experience_level || 'entry');
      return careerPaths[levelKey] || [];
    } catch (error) {
      console.error('Error getting career path:', error);
      return [];
    }
  }

  private mapExperienceLevel(level: string): string {
    const m: Record<string, string> = { entry: 'junior', junior: 'junior', mid: 'mid', mid_level: 'mid', senior: 'senior', lead: 'senior', principal: 'senior' };
    return m[level.toLowerCase()] || 'junior';
  }

  async getCareerRecommendations(userId: string): Promise<CareerRecommendation[]> {
    try {
      const userSkills = await sql`
        SELECT s.name FROM user_skills us JOIN skills s ON s.id = us.skill_id WHERE us.user_id = ${userId}
      `.catch(() => []);
      const skillNames = userSkills.map((s: any) => s.name as string);

      const jobMarketData = await sql`
        SELECT experience_level, job_type, COUNT(*) as job_count,
          AVG(salary_min) as avg_min_salary, AVG(salary_max) as avg_max_salary
        FROM jobs WHERE is_active = true
        GROUP BY experience_level, job_type ORDER BY job_count DESC LIMIT 10
      `.catch(() => []);

      const recommendations: CareerRecommendation[] = [];
      for (const m of jobMarketData) {
        const requiredSkills = this.getRequiredSkillsForLevel(m.experience_level);
        const matchScore = skillNames.filter(s => requiredSkills.some(r => r.toLowerCase().includes(s.toLowerCase()))).length / Math.max(requiredSkills.length, 1);
        if (matchScore > 0.4) {
          recommendations.push({
            role: `${m.experience_level} ${m.job_type}`,
            matchScore,
            skillsToAcquire: requiredSkills.filter(r => !skillNames.some(s => r.toLowerCase().includes(s.toLowerCase()))),
            estimatedTimeline: this.estimateTimeline(m.experience_level),
            salaryRange: `${Math.round(Number(m.avg_min_salary) || 0)}k – ${Math.round(Number(m.avg_max_salary) || 0)}k`,
            companiesHiring: await this.getCompaniesForRole(m.experience_level, m.job_type),
          });
        }
      }
      return recommendations.sort((a, b) => b.matchScore - a.matchScore).slice(0, 5);
    } catch (error) {
      console.error('Error getting career recommendations:', error);
      return [];
    }
  }

  private getRequiredSkillsForLevel(level: string): string[] {
    const m: Record<string, string[]> = {
      entry: ['JavaScript', 'Python', 'HTML', 'CSS'],
      junior: ['JavaScript', 'TypeScript', 'React', 'Node.js', 'Git'],
      mid: ['System Design', 'Testing', 'CI/CD', 'Database', 'API Design'],
      senior: ['Architecture', 'Leadership', 'Performance', 'Security', 'Scalability'],
      lead: ['Team Management', 'Architecture', 'Strategic Planning', 'Mentoring'],
    };
    return m[level?.toLowerCase()] || m.junior;
  }

  private estimateTimeline(level: string): string {
    const t: Record<string, string> = { entry: '0-1 years', junior: '1-3 years', mid: '3-5 years', senior: '5-8 years', lead: '8+ years' };
    return t[level?.toLowerCase()] || '2-4 years';
  }

  private async getCompaniesForRole(level: string, type: string): Promise<string[]> {
    try {
      const rows = await sql`
        SELECT DISTINCT ep.company_name
        FROM jobs j JOIN employer_profiles ep ON ep.id = j.employer_id
        WHERE j.experience_level = ${level} AND j.job_type = ${type} AND j.is_active = true LIMIT 5
      `;
      return rows.map((r: any) => String(r.company_name));
    } catch { return []; }
  }

  async getMarketIntelligence(): Promise<any[]> {
    try {
      return await sql`
        SELECT s.name as skill, COUNT(js.skill_id) as demand, AVG(j.salary_min) as avg_salary
        FROM job_skills js JOIN skills s ON s.id = js.skill_id JOIN jobs j ON j.id = js.job_id
        WHERE j.is_active = true GROUP BY s.name ORDER BY demand DESC LIMIT 20
      `;
    } catch { return []; }
  }
}

export const careerIntelligence = new CareerIntelligenceService();
