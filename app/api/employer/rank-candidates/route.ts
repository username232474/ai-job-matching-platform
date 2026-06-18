import { neon } from '@neondatabase/serverless';
import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import jwt from 'jsonwebtoken';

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

    const { jobId } = await request.json();

    if (!jobId) {
      return NextResponse.json({ error: 'Job ID required' }, { status: 400 });
    }

    // Get job requirements
    const job = await sql`
      SELECT * FROM jobs WHERE id = ${jobId} AND "employerId" = ${user.id}
    `;

    if (job.length === 0) {
      return NextResponse.json({ error: 'Job not found' }, { status: 404 });
    }

    // Get job required skills
    const jobSkills = await sql`
      SELECT s.id, s.name, js.importance
      FROM job_skills js
      JOIN skills s ON js."skillId" = s.id
      WHERE js."jobId" = ${jobId}
    `;

    // Get all applicants for this job
    const applicants = await sql`
      SELECT 
        a.id as application_id,
        a.status,
        a."appliedAt",
        a."jobSeekerId" as user_id,
        u.name,
        u.email,
        p.bio,
        p.location,
        p."resumeUrl",
        p."githubUrl",
        p."linkedinUrl"
      FROM applications a
      JOIN users u ON a."jobSeekerId" = u.id
      LEFT JOIN job_seeker_profiles p ON u.id = p."userId"
      WHERE a."jobId" = ${jobId}
    `;

    // Get skills for each applicant
    const rankedCandidates = await Promise.all(applicants.map(async (applicant) => {
      const skills = await sql`
        SELECT s.name, jss.proficiency, jss."yearsOfExperience"
        FROM job_seeker_skills jss
        JOIN skills s ON jss."skillId" = s.id
        WHERE jss."jobSeekerId" = ${applicant.user_id}
      `;

      // Calculate skill match
      const matchedSkills = [];
      const missingSkills = [];
      
      for (const jobSkill of jobSkills) {
        const hasSkill = skills.some(s => s.name.toLowerCase() === jobSkill.name.toLowerCase());
        if (hasSkill) {
          matchedSkills.push(jobSkill.name);
        } else {
          missingSkills.push(jobSkill.name);
        }
      }

      const matchPercentage = jobSkills.length > 0 
        ? Math.round((matchedSkills.length / jobSkills.length) * 100)
        : 0;

      // Calculate experience match
      const totalExperience = skills.reduce((sum, s) => sum + (parseFloat(s.years_of_experience) || 0), 0);
      
      // Calculate final score (weighted: 70% skills, 30% experience)
      const finalScore = Math.round((matchPercentage * 0.7) + (Math.min(totalExperience / 10, 100) * 0.3));

      return {
        ...applicant,
        skills,
        matchedSkills,
        missingSkills,
        matchPercentage: finalScore,
        totalExperience: Math.round(totalExperience),
        recommendation: finalScore >= 80 ? "Strongly Recommended" :
                        finalScore >= 60 ? "Recommended" :
                        finalScore >= 40 ? "Consider" : "Not Recommended"
      };
    }));

    // Sort by match percentage
    rankedCandidates.sort((a, b) => b.matchPercentage - a.matchPercentage);

    return NextResponse.json({
      success: true,
      job: job[0],
      jobSkills,
      candidates: rankedCandidates,
      summary: {
        totalApplicants: rankedCandidates.length,
        averageMatch: Math.round(rankedCandidates.reduce((sum, c) => sum + c.matchPercentage, 0) / rankedCandidates.length) || 0,
        strongMatches: rankedCandidates.filter(c => c.matchPercentage >= 80).length,
        potentialMatches: rankedCandidates.filter(c => c.matchPercentage >= 60 && c.matchPercentage < 80).length,
      }
    });
  } catch (error) {
    console.error('Rank candidates error:', error);
    return NextResponse.json({ error: 'Failed to rank candidates' }, { status: 500 });
  }
}
