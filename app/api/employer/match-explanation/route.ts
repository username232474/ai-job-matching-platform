import { neon } from '@neondatabase/serverless';
import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import jwt from 'jsonwebtoken';
import { canonicalizeSkillName } from '@backend/lib/skills/canonicalizer';
import { getUserSkills } from '@backend/lib/skills/queries';

const sql = neon(process.env.DATABASE_URL!);
const SECRET = process.env.JWT_SECRET || 'secret';

async function getUser() {
  const token = (await cookies()).get('auth_token')?.value;
  if (!token) return null;
  try {
    return jwt.verify(token, SECRET) as any;
  } catch {
    return null;
  }
}

export async function POST(request: Request) {
  try {
    const user = await getUser();
    if (!user || user.role !== 'employer') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { jobId, candidateId } = await request.json();

    // Get job skills
    const jobSkills = await sql`
      SELECT s.name, js.importance
      FROM job_skills js
      JOIN skills s ON js.skill_id = s.id
      WHERE js.job_id = ${jobId}
    `;

    // Get candidate skills
    const candidateSkillRows = await getUserSkills(candidateId);
    const candidateSkills = candidateSkillRows.map((s) => ({
      name: s.name,
      proficiency: s.proficiency ?? 'intermediate',
      years_of_experience: s.yearsOfExperience ?? 0,
    }));

    // Calculate match explanation
    const matched = [];
    const missing = [];
    const partial = [];

    const candidateSkillMap = candidateSkills.map((s: any) => ({
      ...s,
      canonicalName: canonicalizeSkillName(String(s.name))
    }));

    for (const jobSkill of jobSkills) {
      const canonicalJobSkill = canonicalizeSkillName(String(jobSkill.name));
      const match = candidateSkillMap.find((s) => s.canonicalName === canonicalJobSkill);
      if (match) {
        matched.push({
          skill: canonicalJobSkill,
          importance: jobSkill.importance,
          proficiency: match.proficiency,
          years: match.years_of_experience
        });
      } else {
        missing.push({
          skill: canonicalJobSkill,
          importance: jobSkill.importance,
          recommendation: `Consider learning ${canonicalJobSkill}`
        });
      }
    }

    // Calculate score
    const score = jobSkills.length > 0 ? (matched.length / jobSkills.length) * 100 : 0;

    return NextResponse.json({
      explanation: {
        score: Math.round(score),
        matched,
        missing,
        summary: `Candidate matches ${matched.length} out of ${jobSkills.length} required skills`,
        recommendation: missing.length > 0 
          ? "Candidate needs additional training in missing skills"
          : "Candidate is well-qualified for this position"
      }
    });
  } catch (error) {
    return NextResponse.json({ error: 'Failed to generate explanation' }, { status: 500 });
  }
}
