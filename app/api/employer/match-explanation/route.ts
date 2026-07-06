export const runtime = 'nodejs';

import { sql } from '@backend/lib/db/client';
import { NextResponse } from 'next/server';
import { getCurrentUser, requireRole } from '@backend/lib/auth/get-user';
import { canonicalizeSkillName } from '@backend/lib/skills/canonicalizer';
import { getUserSkills } from '@backend/lib/skills/queries';

export async function POST(request: Request) {
  try {
    const user = requireRole(await getCurrentUser(), ['employer', 'admin']);
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { jobId, candidateId } = await request.json();

    // Get job skills
    const jobSkills = await sql`
      SELECT s.name, js.importance
      FROM job_skills js
      JOIN skills s ON js."skillId" = s.id
      WHERE js."jobId" = ${jobId}
    `;

    // Get candidate skills
    const candidateSkillRows = await getUserSkills(candidateId);
    const candidateSkillMap = candidateSkillRows.map(s => ({
      name: s.name,
      proficiency: s.proficiency ?? 'intermediate',
      yearsOfExperience: s.yearsOfExperience ?? 0,
      canonicalName: canonicalizeSkillName(String(s.name)),
    }));

    const matched = [];
    const missing = [];

    for (const jobSkill of jobSkills) {
      const canonicalJobSkill = canonicalizeSkillName(String(jobSkill.name));
      const match = candidateSkillMap.find(s => s.canonicalName === canonicalJobSkill);
      if (match) {
        matched.push({
          skill: canonicalJobSkill,
          importance: jobSkill.importance,
          proficiency: match.proficiency,
          years: match.yearsOfExperience,
        });
      } else {
        missing.push({
          skill: canonicalJobSkill,
          importance: jobSkill.importance,
          recommendation: `Consider learning ${canonicalJobSkill}`,
        });
      }
    }

    const score = jobSkills.length > 0 ? (matched.length / jobSkills.length) * 100 : 0;

    return NextResponse.json({
      explanation: {
        score: Math.round(score),
        matched,
        missing,
        summary: `Candidate matches ${matched.length} out of ${jobSkills.length} required skills`,
        recommendation: missing.length > 0
          ? 'Candidate needs additional training in missing skills'
          : 'Candidate is well-qualified for this position',
      },
    });
  } catch (error) {
    console.error('match-explanation error:', error);
    return NextResponse.json({ error: 'Failed to generate explanation' }, { status: 500 });
  }
}
