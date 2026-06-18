import { neon } from '@neondatabase/serverless';
import { getUserSkillNames } from '@backend/lib/skills/queries';

const sql = neon(process.env.DATABASE_URL!);

export interface CareerPath {
  currentLevel: string;
  nextLevel: string;
  timeline: string;
  requiredSkills: string[];
  salaryIncrease: string;
  salaryRangeETB: string;
  marketDemand: 'high' | 'medium' | 'low';
}

export interface CareerRecommendation {
  role: string;
  matchScore: number;
  skillsToAcquire: string[];
  estimatedTimeline: string;
  salaryRange: string;
  salaryRangeETB: string;
  companiesHiring: string[];
}

// Ethiopian market salary ranges (ETB/month)
const ETB_SALARY_RANGES: Record<string, { min: number; max: number }> = {
  entry:   { min: 8_000,   max: 20_000  },
  junior:  { min: 15_000,  max: 40_000  },
  mid:     { min: 35_000,  max: 80_000  },
  senior:  { min: 70_000,  max: 150_000 },
  lead:    { min: 120_000, max: 250_000 },
};

function etbRange(level: string): string {
  const r = ETB_SALARY_RANGES[level] ?? ETB_SALARY_RANGES.mid;
  return `${(r.min / 1000).toFixed(0)}k – ${(r.max / 1000).toFixed(0)}k ETB/month`;
}

export class CareerIntelligenceService {
  async getCareerPath(userId: string): Promise<CareerPath[]> {
    try {
      const profileRows = await sql`
        SELECT "experienceLevel", "jobType", "workMode"
        FROM job_seeker_profiles WHERE "userId" = ${userId} LIMIT 1
      `;
      if (!profileRows.length) return [];
      const profile = profileRows[0];

      const careerPaths: Record<string, CareerPath[]> = {
        entry: [
          {
            currentLevel: 'Entry Level', nextLevel: 'Junior Developer', timeline: '1–2 years',
            requiredSkills: ['Git', 'Testing', 'API Design'],
            salaryIncrease: '40–60%', salaryRangeETB: etbRange('junior'), marketDemand: 'high',
          },
        ],
        junior: [
          {
            currentLevel: 'Junior Developer', nextLevel: 'Mid-Level Developer', timeline: '2–3 years',
            requiredSkills: ['System Design', 'CI/CD', 'Database Optimization', 'Code Review'],
            salaryIncrease: '30–50%', salaryRangeETB: etbRange('mid'), marketDemand: 'high',
          },
          {
            currentLevel: 'Junior Developer', nextLevel: 'Senior Developer', timeline: '4–6 years',
            requiredSkills: ['Architecture', 'Leadership', 'Mentoring', 'Security'],
            salaryIncrease: '60–80%', salaryRangeETB: etbRange('senior'), marketDemand: 'high',
          },
        ],
        mid: [
          {
            currentLevel: 'Mid-Level Developer', nextLevel: 'Senior Developer', timeline: '2–3 years',
            requiredSkills: ['Architecture Patterns', 'Performance Optimization', 'Team Leadership'],
            salaryIncrease: '40–60%', salaryRangeETB: etbRange('senior'), marketDemand: 'high',
          },
          {
            currentLevel: 'Mid-Level Developer', nextLevel: 'Tech Lead', timeline: '3–5 years',
            requiredSkills: ['System Architecture', 'Project Management', 'Strategic Planning'],
            salaryIncrease: '50–70%', salaryRangeETB: etbRange('lead'), marketDemand: 'medium',
          },
        ],
        senior: [
          {
            currentLevel: 'Senior Developer', nextLevel: 'Tech Lead', timeline: '1–2 years',
            requiredSkills: ['Team Management', 'Architecture Decisions', 'Technical Strategy'],
            salaryIncrease: '20–40%', salaryRangeETB: etbRange('lead'), marketDemand: 'high',
          },
        ],
        lead: [
          {
            currentLevel: 'Tech Lead', nextLevel: 'Engineering Manager / CTO', timeline: '2–4 years',
            requiredSkills: ['People Management', 'Budget Planning', 'OKR Setting', 'Organizational Design'],
            salaryIncrease: '30–50%', salaryRangeETB: '200k – 500k+ ETB/month', marketDemand: 'medium',
          },
        ],
      };

      const levelKey = this.mapExperienceLevel(String(profile.experienceLevel || 'entry'));
      return careerPaths[levelKey] || careerPaths.junior;
    } catch (error) {
      console.error('Error getting career path:', error);
      return [];
    }
  }

  private mapExperienceLevel(level: string): string {
    const m: Record<string, string> = {
      entry: 'entry', junior: 'junior', mid: 'mid', mid_level: 'mid',
      senior: 'senior', lead: 'lead', principal: 'lead',
    };
    return m[level.toLowerCase()] ?? 'junior';
  }

  async getCareerRecommendations(userId: string): Promise<CareerRecommendation[]> {
    try {
      const skillNames = await getUserSkillNames(userId);

      // Read real job market data from DB (camelCase columns)
      const jobMarketData = await sql`
        SELECT "experienceLevel", "jobType", COUNT(*) AS job_count,
               AVG("salaryMin") AS avg_min_salary, AVG("salaryMax") AS avg_max_salary
        FROM jobs WHERE "isActive" = true AND "experienceLevel" IS NOT NULL
        GROUP BY "experienceLevel", "jobType"
        ORDER BY job_count DESC LIMIT 10
      `.catch(() => []);

      const recommendations: CareerRecommendation[] = [];
      for (const m of jobMarketData) {
        const requiredSkills = this.getRequiredSkillsForLevel(String(m.experienceLevel || ''));
        const matchScore =
          skillNames.filter((s) =>
            requiredSkills.some((r) => r.toLowerCase().includes(s.toLowerCase()))
          ).length / Math.max(requiredSkills.length, 1);

        if (matchScore > 0.3) {
          const minSal = Math.round(Number(m.avg_min_salary) || 0);
          const maxSal = Math.round(Number(m.avg_max_salary) || 0);
          // Convert USD → ETB (approx. 1 USD = 120 ETB for display)
          const etbMin = Math.round(minSal * 120 / 1000);
          const etbMax = Math.round(maxSal * 120 / 1000);
          recommendations.push({
            role: `${m.experienceLevel} ${m.jobType}`,
            matchScore,
            skillsToAcquire: requiredSkills.filter(
              (r) => !skillNames.some((s) => r.toLowerCase().includes(s.toLowerCase()))
            ),
            estimatedTimeline: this.estimateTimeline(String(m.experienceLevel || '')),
            salaryRange: `$${minSal}k – $${maxSal}k`,
            salaryRangeETB: `${etbMin}k – ${etbMax}k ETB/month`,
            companiesHiring: await this.getCompaniesForRole(
              String(m.experienceLevel || ''),
              String(m.jobType || '')
            ),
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
      entry:  ['JavaScript', 'Python', 'HTML', 'CSS', 'Git'],
      junior: ['JavaScript', 'TypeScript', 'React', 'Node.js', 'Git', 'SQL'],
      mid:    ['System Design', 'Testing', 'CI/CD', 'PostgreSQL', 'API Design', 'Docker'],
      senior: ['Architecture', 'Leadership', 'Performance', 'Security', 'Scalability', 'Mentoring'],
      lead:   ['Team Management', 'Architecture', 'Strategic Planning', 'Mentoring', 'OKR'],
    };
    return m[level?.toLowerCase()] ?? m.junior;
  }

  private estimateTimeline(level: string): string {
    const t: Record<string, string> = {
      entry: '0–1 years', junior: '1–3 years', mid: '3–5 years',
      senior: '5–8 years', lead: '8+ years',
    };
    return t[level?.toLowerCase()] ?? '2–4 years';
  }

  private async getCompaniesForRole(level: string, type: string): Promise<string[]> {
    try {
      const rows = await sql`
        SELECT DISTINCT ep."companyName"
        FROM jobs j
        JOIN employer_profiles ep ON ep.id = j."employerId"
        WHERE j."experienceLevel" = ${level}
          AND j."jobType" = ${type}
          AND j."isActive" = true
        LIMIT 5
      `;
      return rows.map((r) => String(r.companyName)).filter(Boolean);
    } catch { return []; }
  }

  async getMarketIntelligence(): Promise<Array<{ skill: string; demand: number; avgSalary: number; avgSalaryETB: number }>> {
    try {
      const rows = await sql`
        SELECT s.name AS skill,
               COUNT(js."skillId") AS demand,
               AVG(j."salaryMin") AS avg_salary
        FROM job_skills js
        JOIN skills s ON s.id = js."skillId"
        JOIN jobs j ON j.id = js."jobId"
        WHERE j."isActive" = true
        GROUP BY s.name
        ORDER BY demand DESC
        LIMIT 20
      `;
      return rows.map((r) => ({
        skill: String(r.skill),
        demand: Number(r.demand),
        avgSalary: Math.round(Number(r.avg_salary) || 0),
        avgSalaryETB: Math.round((Number(r.avg_salary) || 0) * 120),
      }));
    } catch { return []; }
  }
}

export const careerIntelligence = new CareerIntelligenceService();
