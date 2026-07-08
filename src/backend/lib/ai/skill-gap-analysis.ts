import { sql } from '@backend/lib/db/client';
import { getUserSkillNames } from '@backend/lib/skills/queries';



export interface SkillGapResult {
  missingSkills: string[];
  partialSkills: string[];
  strongSkills: string[];
  skillScores: Record<string, number>;
  overallMatchScore: number;
  recommendations: string[];
  learningResources: Record<string, string[]>;
}

// Curated learning resources for common skills
const LEARNING_RESOURCES: Record<string, string[]> = {
  react:       ['react.dev', 'Scrimba React Course', 'Egghead.io'],
  typescript:  ['TypeScript Handbook', 'Matt Pocock Total TypeScript', 'Execute Program'],
  python:      ['Real Python', 'Python.org Tutorial', 'Codecademy Python'],
  sql:         ['Mode Analytics SQL Tutorial', 'SQLZoo', 'PostgreSQL Tutorial'],
  docker:      ['Docker Official Docs', 'KodeKloud Docker for Beginners'],
  'node.js':   ['Node.js Official Docs', 'NodeSchool', 'Full Stack Open'],
  'next.js':   ['Next.js Official Docs', 'Lee Rob YouTube Channel'],
  git:         ['Pro Git Book (free)', 'Learn Git Branching', 'GitHub Skills'],
  'system design': ['System Design Primer (GitHub)', 'Grokking System Design'],
  testing:     ['Testing JavaScript', 'Vitest Docs', 'Testing Library Docs'],
};

function getResources(skill: string): string[] {
  const key = skill.toLowerCase().replace(/[.\s]+/g, '');
  for (const [k, v] of Object.entries(LEARNING_RESOURCES)) {
    if (key.includes(k.replace(/[.\s]+/g, '')) || k.replace(/[.\s]+/g, '').includes(key)) {
      return v;
    }
  }
  return [`Search "${skill}" on Coursera, Udemy, or YouTube`];
}

export class SkillGapAnalysisService {
  async analyzeSkillGap(userId: string, jobId: string): Promise<SkillGapResult> {
    const userSkillNames = await getUserSkillNames(userId);
    const userSkillsLower = userSkillNames.map((n) => n.toLowerCase());

    const jobSkillRows = await sql`
      SELECT s.name, js.importance FROM job_skills js
      JOIN skills s ON s.id = js."skillId"
      WHERE js."jobId" = ${jobId}
    `.catch(() => []);

    const jobSkills = jobSkillRows.map((s) => ({
      name: String(s.name),
      importance: String(s.importance || 'required'),
    }));

    const skillScores: Record<string, number> = {};
    const missingSkills: string[] = [];
    const partialSkills: string[] = [];
    const strongSkills: string[] = [];
    const learningResources: Record<string, string[]> = {};

    for (const jobSkill of jobSkills) {
      const nameLower = jobSkill.name.toLowerCase();
      // Check exact match or synonym (e.g., "react.js" vs "react")
      const matched = userSkillsLower.some(
        (us) => us === nameLower || us.includes(nameLower) || nameLower.includes(us)
      );

      if (!matched) {
        missingSkills.push(jobSkill.name);
        skillScores[jobSkill.name] = 0;
        learningResources[jobSkill.name] = getResources(jobSkill.name);
      } else {
        // Check proficiency depth — for now assume intermediate = 0.75
        const score = 0.75;
        skillScores[jobSkill.name] = score;
        if (score >= 0.7) strongSkills.push(jobSkill.name);
        else partialSkills.push(jobSkill.name);
      }
    }

    const totalSkills = jobSkills.length;
    const matchedWeight = strongSkills.length + partialSkills.length * 0.5;
    const overallMatchScore = totalSkills > 0 ? matchedWeight / totalSkills : 0;
    const recommendations = this.generateRecommendations(
      missingSkills, partialSkills, overallMatchScore, userSkillNames.length
    );

    return {
      missingSkills,
      partialSkills,
      strongSkills,
      skillScores,
      overallMatchScore,
      recommendations,
      learningResources,
    };
  }

  private generateRecommendations(
    missingSkills: string[],
    partialSkills: string[],
    overallScore: number,
    totalUserSkills: number
  ): string[] {
    const r: string[] = [];

    if (missingSkills.length === 0 && partialSkills.length === 0 && overallScore > 0) {
      r.push('🎯 You meet all the requirements — apply with confidence!');
      return r;
    }

    if (overallScore === 0 || (missingSkills.length === 0 && partialSkills.length === 0 && overallScore === 0)) {
      r.push('📝 Complete your profile with skills and experience to see your match score.');
      return r;
    }

    if (missingSkills.length > 0) {
      const top = missingSkills.slice(0, 3);
      r.push(`📚 Priority skills to learn: ${top.join(', ')}`);
    }

    if (partialSkills.length > 0) {
      r.push(`⬆️ Deepen your knowledge in: ${partialSkills.slice(0, 3).join(', ')}`);
    }

    if (overallScore < 0.4) {
      r.push('💡 Consider building portfolio projects to demonstrate your skills');
      r.push('🎓 Look for internships or junior roles to build experience first');
    } else if (overallScore < 0.7) {
      r.push('✅ Good foundation — focus on the missing skills to close the gap');
    } else {
      r.push('🚀 Strong match! Highlight your matched skills in your cover letter');
    }

    if (totalUserSkills < 5) {
      r.push('👤 Add more skills to your profile to improve your AI match score');
    }

    return r;
  }

  async analyzeMarketSkillGap(userId: string): Promise<{
    missing: Array<{ name: string; demand: number }>;
  }> {
    try {
      // Get user's current skills
      const userSkills = (await getUserSkillNames(userId)).map((name) => name.toLowerCase());

      // Query skills across ALL active jobs
      const marketSkillsRes = await sql`
        SELECT s.name, COUNT(DISTINCT js."jobId")::int AS demand
        FROM job_skills js
        JOIN skills s ON s.id = js."skillId"
        JOIN jobs j ON j.id = js."jobId"
        WHERE j."isActive" = true
        GROUP BY s.id, s.name
        ORDER BY demand DESC
      `;

      // Filter out skills the user already has
      const missingSkills = marketSkillsRes
        .filter(skill => !userSkills.includes(String(skill.name).toLowerCase()))
        .map(skill => ({
          name: String(skill.name),
          demand: Number(skill.demand)
        }));

      return {
        missing: missingSkills,
      };
    } catch (error) {
      console.error('Error analyzing market skill gap:', error);
      return { missing: [] };
    }
  }

  async getCareerPathRecommendations(userId: string): Promise<Array<{
    job: Record<string, unknown>;
    matchScore: number;
  }>> {
    try {
      const profileRows = await sql`
        SELECT "experienceLevel", "jobType"
        FROM job_seeker_profiles WHERE "userId" = ${userId} LIMIT 1
      `.catch(() => []);

      if (!profileRows.length) return [];
      const profile = profileRows[0];
      const skillNames = await getUserSkillNames(userId);

      const currentLevel = String(profile['experienceLevel'] || 'entry');
      const nextLevel = (
        ({ entry: 'junior', junior: 'mid', mid: 'senior', senior: 'lead' } as Record<string, string>)[currentLevel]
      ) ?? 'mid';

      const nextLevelJobs = await sql`
        SELECT j.*, ep."companyName" AS company
        FROM jobs j
        LEFT JOIN employer_profiles ep ON ep.id = j."employerId"
        WHERE j."isActive" = true
          AND j."experienceLevel" = ${nextLevel}
        LIMIT 10
      `.catch(() => []);

      return nextLevelJobs
        .map((job) => {
          const desc = String(job.description || '').toLowerCase();
          const skillMatches = skillNames.filter(
            (s) => desc.includes(s.toLowerCase())
          ).length;
          return {
            job: job as Record<string, unknown>,
            matchScore: skillMatches / Math.max(skillNames.length, 1),
          };
        })
        .filter((r) => r.matchScore > 0.2)
        .sort((a, b) => b.matchScore - a.matchScore)
        .slice(0, 5);
    } catch (error) {
      console.error('Error getting career path recommendations:', error);
      return [];
    }
  }
}

export const skillGapAnalysis = new SkillGapAnalysisService();
