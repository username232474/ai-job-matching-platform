export const runtime = 'nodejs';

import { sql } from '@backend/lib/db/client';
import { NextResponse } from 'next/server';
import { getCurrentUser, requireRole } from '@backend/lib/auth/get-user';

export async function POST(request: Request) {
  try {
    const user = requireRole(await getCurrentUser(), ['employer', 'admin']);
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { jobId } = await request.json();
    if (!jobId) {
      return NextResponse.json({ error: 'Job ID required' }, { status: 400 });
    }

    // Resolve employer profile id
    const epRows = await sql`
      SELECT id FROM employer_profiles WHERE "userId" = ${user.id} LIMIT 1
    `;
    if (!epRows.length) {
      return NextResponse.json({ error: 'Employer profile not found' }, { status: 404 });
    }
    const employerProfileId = String(epRows[0].id);

    const job = await sql`
      SELECT * FROM jobs WHERE id = ${jobId} AND "employerId" = ${employerProfileId}
    `;
    if (job.length === 0) {
      return NextResponse.json({ error: 'Job not found' }, { status: 404 });
    }

    const jobSkills = await sql`
      SELECT s.id, s.name, js.importance
      FROM job_skills js
      JOIN skills s ON js."skillId" = s.id
      WHERE js."jobId" = ${jobId}
    `;

    const applicants = await sql`
      SELECT
        a.id          AS application_id,
        a.status,
        a."appliedAt" AS applied_at,
        a."jobSeekerId" AS user_id,
        u.name,
        u.email,
        p.bio,
        p.location,
        p."resumeUrl"   AS resume_url,
        p."githubUrl"   AS github_url,
        p."linkedinUrl" AS linkedin_url
      FROM applications a
      JOIN users u ON a."jobSeekerId" = u.id
      LEFT JOIN job_seeker_profiles p ON u.id = p."userId"
      WHERE a."jobId" = ${jobId}
    `;

    const rankedCandidates = await Promise.all(applicants.map(async applicant => {
      const skills = await sql`
        SELECT s.name, jss.proficiency, jss."yearsOfExperience" AS years_of_experience
        FROM job_seeker_skills jss
        JOIN skills s ON jss."skillId" = s.id
        WHERE jss."jobSeekerId" = ${applicant.user_id}
      `;

      const matchedSkills: string[] = [];
      const missingSkills: string[] = [];

      for (const jobSkill of jobSkills) {
        const hasSkill = skills.some(
          s => String(s.name).toLowerCase() === String(jobSkill.name).toLowerCase()
        );
        if (hasSkill) {
          matchedSkills.push(String(jobSkill.name));
        } else {
          missingSkills.push(String(jobSkill.name));
        }
      }

      const matchPercentage = jobSkills.length > 0
        ? Math.round((matchedSkills.length / jobSkills.length) * 100)
        : 0;

      const totalExperience = skills.reduce(
        (sum, s) => sum + (parseFloat(String(s.years_of_experience)) || 0),
        0
      );

      const finalScore = Math.round(
        matchPercentage * 0.7 + Math.min((totalExperience / 10) * 100, 100) * 0.3
      );

      return {
        applicationId: String(applicant.application_id),
        status: applicant.status,
        appliedAt: applicant.applied_at,
        userId: String(applicant.user_id),
        name: applicant.name,
        email: applicant.email,
        bio: applicant.bio,
        location: applicant.location,
        resumeUrl: applicant.resume_url,
        githubUrl: applicant.github_url,
        linkedinUrl: applicant.linkedin_url,
        skills: skills.map(s => ({ name: s.name, proficiency: s.proficiency, years: s.years_of_experience })),
        matchedSkills,
        missingSkills,
        matchPercentage: finalScore,
        totalExperience: Math.round(totalExperience),
        recommendation:
          finalScore >= 80 ? 'Strongly Recommended'
          : finalScore >= 60 ? 'Recommended'
          : finalScore >= 40 ? 'Consider'
          : 'Not Recommended',
      };
    }));

    rankedCandidates.sort((a, b) => b.matchPercentage - a.matchPercentage);

    const total = rankedCandidates.length;
    const avgMatch = total > 0
      ? Math.round(rankedCandidates.reduce((s, c) => s + c.matchPercentage, 0) / total)
      : 0;

    return NextResponse.json({
      success: true,
      job: job[0],
      jobSkills,
      candidates: rankedCandidates,
      summary: {
        totalApplicants: total,
        averageMatch: avgMatch,
        strongMatches: rankedCandidates.filter(c => c.matchPercentage >= 80).length,
        potentialMatches: rankedCandidates.filter(c => c.matchPercentage >= 60 && c.matchPercentage < 80).length,
      },
    });
  } catch (error) {
    console.error('Rank candidates error:', error);
    return NextResponse.json({ error: 'Failed to rank candidates' }, { status: 500 });
  }
}
