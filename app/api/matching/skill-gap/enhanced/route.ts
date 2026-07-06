export const runtime = 'nodejs';

import { sql } from '@backend/lib/db/client';
import { NextResponse } from 'next/server';
import { getCurrentUser } from '@backend/lib/auth/get-user';
import { getUserSkills } from '@backend/lib/skills/queries';

export async function POST(request: Request) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { jobId } = await request.json();
    if (!jobId) {
      return NextResponse.json({ error: 'Job ID required' }, { status: 400 });
    }

    const jobResult = await sql`
      SELECT title, description, "experienceLevel" FROM jobs WHERE id = ${jobId}
    `;
    if (jobResult.length === 0) {
      return NextResponse.json({ error: 'Job not found' }, { status: 404 });
    }

    const jobSkills = await sql`
      SELECT s.id, s.name, js.importance
      FROM job_skills js
      JOIN skills s ON js."skillId" = s.id
      WHERE js."jobId" = ${jobId}
    `;

    const userSkillRows = await getUserSkills(user.id);
    const userSkills = userSkillRows.map(s => ({
      name: String(s.name),
      proficiency: s.proficiency ?? 'intermediate',
      yearsOfExperience: s.yearsOfExperience ?? 0,
    }));

    const matchedSkills: Array<{ name: string; importance: unknown; proficiency: string; years: number }> = [];
    const missingSkills: Array<{ name: string; importance: unknown }> = [];
    const partialSkills: Array<{ name: string; importance: unknown; relatedSkill: string }> = [];

    for (const jobSkill of jobSkills) {
      const jobSkillName = String(jobSkill.name).toLowerCase();
      const exact = userSkills.find(s => s.name.toLowerCase() === jobSkillName);

      if (exact) {
        matchedSkills.push({
          name: String(jobSkill.name),
          importance: jobSkill.importance,
          proficiency: exact.proficiency,
          years: exact.yearsOfExperience,
        });
      } else {
        const partial = userSkills.find(
          s => s.name.toLowerCase().includes(jobSkillName) || jobSkillName.includes(s.name.toLowerCase())
        );
        if (partial) {
          partialSkills.push({
            name: String(jobSkill.name),
            importance: jobSkill.importance,
            relatedSkill: partial.name,
          });
        } else {
          missingSkills.push({
            name: String(jobSkill.name),
            importance: jobSkill.importance,
          });
        }
      }
    }

    const totalWeight = jobSkills.reduce(
      (sum, s) => sum + (s.importance === 'must_have' ? 2 : 1), 0
    );
    const earnedWeight = matchedSkills.reduce(
      (sum, s) => sum + (s.importance === 'must_have' ? 2 : 1), 0
    );
    const partialWeight = partialSkills.reduce(
      (sum, s) => sum + (s.importance === 'must_have' ? 1 : 0.5), 0
    );
    const score = totalWeight > 0 ? ((earnedWeight + partialWeight) / totalWeight) * 100 : 0;

    const learningResources = missingSkills.map(skill => ({
      skill: skill.name,
      importance: skill.importance,
      courses: [
        { platform: 'Coursera', url: `https://coursera.org/search?query=${encodeURIComponent(skill.name)}` },
        { platform: 'Udemy', url: `https://udemy.com/courses/search/?q=${encodeURIComponent(skill.name)}` },
        { platform: 'YouTube', url: `https://youtube.com/results?search_query=${encodeURIComponent(skill.name)}+tutorial` },
        { platform: 'freeCodeCamp', url: `https://freecodecamp.org/news/search/?query=${encodeURIComponent(skill.name)}` },
      ],
    }));

    const estimatedWeeks = missingSkills.length * 2 + partialSkills.length;
    const roundedScore = Math.round(score);
    const priority =
      roundedScore >= 80 ? 'Ready to Apply'
      : roundedScore >= 60 ? 'Close Match'
      : roundedScore >= 40 ? 'Skill Gap Detected'
      : 'Significant Gap';

    return NextResponse.json({
      success: true,
      gap: {
        jobTitle: String(jobResult[0].title),
        matchScore: roundedScore,
        priority,
        matched: matchedSkills,
        missing: missingSkills,
        partial: partialSkills,
        summary: {
          matchedCount: matchedSkills.length,
          missingCount: missingSkills.length,
          partialCount: partialSkills.length,
          estimatedTimeToClose: `${estimatedWeeks} weeks`,
        },
        learningResources,
        recommendations: missingSkills.map(
          skill => `Complete a course in ${skill.name} to improve your match`
        ),
      },
    });
  } catch (error) {
    console.error('Enhanced skill gap error:', error);
    return NextResponse.json({ error: 'Failed to analyze skill gap' }, { status: 500 });
  }
}
