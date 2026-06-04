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
    // Get user skills from user_skills table
    const userSkillsResult = await sql`
      SELECT s.name FROM user_skills us
      JOIN skills s ON s.id = us.skill_id
      WHERE us.user_id = ${userId}
    `.catch(() => []);
    const userSkills = userSkillsResult.map((s: any) => ({ name: s.name as string, proficiency: 'intermediate', years: 0 }));

    // Get job required skills
    const jobSkillsResult = await sql`
      SELECT s.name, js.importance FROM job_skills js
      JOIN skills s ON s.id = js.skill_id
      WHERE js.job_id = ${jobId}
    `.catch(() => []);
    const jobSkills = jobSkillsResult.map((s: any) => ({ name: s.name as string, importance: s.importance || 'required' }));

    const skillScores: Record<string, number> = {};
    const missingSkills: string[] = [];
    const partialSkills: string[] = [];
    const strongSkills: string[] = [];

    for (const jobSkill of jobSkills) {
      const userSkill = userSkills.find(us => us.name.toLowerCase() === jobSkill.name.toLowerCase());
      if (!userSkill) { missingSkills.push(jobSkill.name); skillScores[jobSkill.name] = 0; }
      else {
        const score = Math.min(1, 0.8);
        skillScores[jobSkill.name] = score;
        if (score >= 0.8) strongSkills.push(jobSkill.name);
        else if (score >= 0.5) partialSkills.push(jobSkill.name);
        else missingSkills.push(jobSkill.name);
      }
    }

    const totalSkills = jobSkills.length;
    const matchedSkills = strongSkills.length + partialSkills.length * 0.5;
    const overallMatchScore = totalSkills > 0 ? matchedSkills / totalSkills : 0;
    const recommendations = this.generateRecommendations(missingSkills, partialSkills, overallMatchScore);
    return { missingSkills, partialSkills, strongSkills, skillScores, overallMatchScore, recommendations };
  }

  private generateRecommendations(missingSkills: string[], partialSkills: string[], overallScore: number): string[] {
    const r: string[] = [];
    if (missingSkills.length > 0) r.push(`Focus on learning: ${missingSkills.slice(0, 3).join(', ')}`);
    if (partialSkills.length > 0) r.push(`Improve your proficiency in: ${partialSkills.slice(0, 3).join(', ')}`);
    if (overallScore < 0.5) r.push('Consider gaining more experience in related roles');
    else if (overallScore < 0.7) r.push('You have a good foundation, focus on advanced skills');
    else r.push('You have strong matching skills, consider leadership roles');
    return r;
  }

  async getCareerPathRecommendations(userId: string): Promise<any[]> {
    try {
      const userProfile = await sql`
        SELECT experience_level, job_type, work_mode
        FROM job_seeker_profiles WHERE user_id = ${userId} LIMIT 1
      `.catch(() => []);
      if (!userProfile.length) return [];
      const profile = userProfile[0];
      const userSkills = await sql`
        SELECT s.name FROM user_skills us JOIN skills s ON s.id = us.skill_id WHERE us.user_id = ${userId}
      `.catch(() => []);
      const skillNames = userSkills.map((s: any) => s.name as string);
      const nextLevelJobs = await sql`
        SELECT j.*, ep.company_name as company
        FROM jobs j LEFT JOIN employer_profiles ep ON ep.id = j.employer_id
        WHERE j.is_active = true AND j.experience_level != ${profile.experience_level}
        LIMIT 10
      `.catch(() => []);
      return nextLevelJobs
        .map((job: any) => ({
          job,
          matchScore: skillNames.filter(skill => job.description?.toLowerCase().includes(skill.toLowerCase())).length / Math.max(skillNames.length, 1),
        }))
        .filter((r: any) => r.matchScore > 0.3)
        .sort((a: any, b: any) => b.matchScore - a.matchScore)
        .slice(0, 5);
    } catch (error) {
      console.error('Error getting career path recommendations:', error);
      return [];
    }
  }
}

export const skillGapAnalysis = new SkillGapAnalysisService();
