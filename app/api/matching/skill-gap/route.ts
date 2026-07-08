export const runtime = 'nodejs';

import { sql } from '@backend/lib/db/client';
import { NextResponse } from 'next/server';
import { getCurrentUser } from '@backend/lib/auth/get-user';
import { getUserSkillNames } from '@backend/lib/skills/queries';
import { skillGapAnalysis } from '@backend/lib/ai/skill-gap-analysis';


// GET /api/matching/skill-gap?jobId=xxx
export async function GET(req: Request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const jobId = new URL(req.url).searchParams.get('jobId');
  if (!jobId) return NextResponse.json({ error: 'jobId required' }, { status: 400 });

  return await analyzeGap(user.id, jobId);
}

// POST /api/matching/skill-gap  body: { jobId }
export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { jobId } = await req.json();
  if (!jobId) return NextResponse.json({ error: 'jobId required' }, { status: 400 });

  return await analyzeGap(user.id, jobId);
}

async function analyzeGap(userId: string, jobId: string) {
  try {
    // Check if this is market mode (analyze across all active jobs)
    if (jobId === 'market') {
      return await analyzeMarketGap(userId);
    }

    // Regular single-job analysis
    const [job] = await sql`SELECT id, title FROM jobs WHERE id = ${jobId}`;
    if (!job) return NextResponse.json({ error: 'Job not found' }, { status: 404 });

    const jobSkillsRes = await sql`
      SELECT s.name, js.importance FROM job_skills js
      JOIN skills s ON s.id = js."skillId"
      WHERE js."jobId" = ${jobId}
    `;

    const userSkills = (await getUserSkillNames(userId)).map((name) => name.toLowerCase());

    const matched = jobSkillsRes.filter(js => userSkills.includes(String(js.name).toLowerCase())).map(js => js.name);
    const missing = jobSkillsRes.filter(js => !userSkills.includes(String(js.name).toLowerCase())).map(js => js.name);
    const jobSkillNames = jobSkillsRes.map((js) => String(js.name).toLowerCase());
    const score = jobSkillNames.length > 0 ? Math.round((matched.length / jobSkillNames.length) * 100) : 0;

    const resources = (missing as string[]).slice(0, 5).map(skill => ({
      skill,
      courses: [
        { platform: 'Coursera', url: `https://coursera.org/search?query=${encodeURIComponent(skill)}` },
        { platform: 'Udemy', url: `https://udemy.com/courses/search/?q=${encodeURIComponent(skill)}` },
        { platform: 'YouTube', url: `https://youtube.com/results?search_query=${encodeURIComponent(skill + ' tutorial')}` },
      ],
    }));

    return NextResponse.json({
      gap: {
        jobId: String(job.id),
        jobTitle: job.title,
        score,
        matched,
        missing,
        partial: [],
        resources,
        estimatedWeeksToClose: missing.length * 2,
      },
    });
  } catch (error) {
    console.error('Skill gap error:', error);
    return NextResponse.json({ error: 'Failed to analyze skill gap' }, { status: 500 });
  }
}

async function analyzeMarketGap(userId: string) {
  try {
    // Use the service layer function
    const result = await skillGapAnalysis.analyzeMarketSkillGap(userId);

    // Return market-wide skill gap analysis
    return NextResponse.json({
      missing: result.missing,
      gap: {
        jobId: 'market',
        jobTitle: 'Market-wide Analysis',
        score: 0,
        matched: [],
        missing: result.missing.map(s => s.name),
        partial: [],
        resources: [],
        estimatedWeeksToClose: 0,
      },
    });
  } catch (error) {
    console.error('Market skill gap error:', error);
    return NextResponse.json({ error: 'Failed to analyze market skill gap' }, { status: 500 });
  }
}
