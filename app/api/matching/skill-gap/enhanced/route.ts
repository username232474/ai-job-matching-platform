import { sql } from '@backend/lib/db/client';
import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import jwt from 'jsonwebtoken';
import { getUserSkills } from '@backend/lib/skills/queries';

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
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { jobId } = await request.json();

    if (!jobId) {
      return NextResponse.json({ error: 'Job ID required' }, { status: 400 });
    }

    // Get job details
    const jobResult = await sql`
      SELECT title, description, "experienceLevel" FROM jobs WHERE id = ${jobId}
    `;
    
    if (jobResult.length === 0) {
      return NextResponse.json({ error: 'Job not found' }, { status: 404 });
    }

    // Get job required skills
    const jobSkills = await sql`
      SELECT s.id, s.name, js.importance
      FROM job_skills js
      JOIN skills s ON js."skillId" = s.id
      WHERE js."jobId" = ${jobId}
    `;

    // Get user's skills
    const userSkillRows = await getUserSkills(user.id);
    const userSkills = userSkillRows.map((s) => ({
      id: s.name,
      name: s.name,
      proficiency: s.proficiency ?? 'intermediate',
      "yearsOfExperience": s.yearsOfExperience ?? 0,
    }));

    // Analyze gap
    const matchedSkills = [];
    const missingSkills = [];
    const partialSkills = [];

    for (const jobSkill of jobSkills) {
      const userSkill = userSkills.find(s => s.name.toLowerCase() === String(jobSkill.name).toLowerCase());
      
      if (userSkill) {
        matchedSkills.push({
          name: jobSkill.name,
          importance: jobSkill.importance,
          proficiency: userSkill.proficiency,
          years: userSkill."yearsOfExperience",
        });
      } else {
        // Check for partial match (similar skills)
        const partialMatch = userSkills.find(s => 
          s.name.toLowerCase().includes(String(jobSkill.name).toLowerCase()) || 
          String(jobSkill.name).toLowerCase().includes(s.name.toLowerCase())
        );
        
        if (partialMatch) {
          partialSkills.push({
            name: jobSkill.name,
            importance: jobSkill.importance,
            relatedSkill: partialMatch.name,
          });
        } else {
          missingSkills.push({
            name: jobSkill.name,
            importance: jobSkill.importance,
          });
        }
      }
    }

    // Calculate score
    const totalWeight = jobSkills.reduce((sum, s) => sum + (s.importance === 'must_have' ? 2 : 1), 0);
    const earnedWeight = matchedSkills.reduce((sum, s) => sum + (s.importance === 'must_have' ? 2 : 1), 0);
    const partialWeight = partialSkills.reduce((sum, s) => sum + (s.importance === 'must_have' ? 1 : 0.5), 0);
    
    const score = totalWeight > 0 ? ((earnedWeight + partialWeight) / totalWeight) * 100 : 0;

    // Generate learning resources
    const learningResources = missingSkills.map(skill => ({
      skill: skill.name,
      importance: skill.importance,
      courses: [
        { platform: 'Coursera', url: `https://coursera.org/search?query=${encodeURIComponent(String(skill.name))}` },
        { platform: 'Udemy', url: `https://udemy.com/courses/search/?q=${encodeURIComponent(String(skill.name))}` },
        { platform: 'YouTube', url: `https://youtube.com/results?search_query=${encodeURIComponent(String(skill.name))}+tutorial` },
        { platform: 'freeCodeCamp', url: `https://freecodecamp.org/news/search/?query=${encodeURIComponent(String(skill.name))}` },
      ],
    }));

    // Estimate time to close gap
    const estimatedWeeks = missingSkills.length * 2 + partialSkills.length;

    // Priority level
    let priority = 'Low';
    if (score >= 80) priority = 'Ready to Apply';
    else if (score >= 60) priority = 'Close Match';
    else if (score >= 40) priority = 'Skill Gap Detected';
    else priority = 'Significant Gap';

    return NextResponse.json({
      success: true,
      gap: {
        jobTitle: jobResult[0].title,
        matchScore: Math.round(score),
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
        recommendations: missingSkills.map(skill => 
          `Complete a course in ${skill.name} to improve your match`
        ),
      },
    });
  } catch (error) {
    console.error('Enhanced skill gap error:', error);
    return NextResponse.json({ error: 'Failed to analyze skill gap' }, { status: 500 });
  }
}
