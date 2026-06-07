export const runtime = 'nodejs';

import { neon } from '@neondatabase/serverless';
import { NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth/get-user';

const sql = neon(process.env.DATABASE_URL!);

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
    const [job] = await sql`SELECT id, title FROM jobs WHERE id = ${jobId}`;
    if (!job) return NextResponse.json({ error: 'Job not found' }, { status: 404 });

    const jobSkillsRes = await sql`
      SELECT s.name, js.importance FROM job_skills js
      JOIN skills s ON s.id = js.skill_id
      WHERE js.job_id = ${jobId}
    `;

    const userSkillsRes = await sql`
      SELECT s.name FROM user_skills us
      JOIN skills s ON s.id = us.skill_id
      WHERE us.user_id = ${userId}
    `.catch(() => []);

    const jobSkills = jobSkillsRes.map(r => String(r.name).toLowerCase());
    const userSkills = userSkillsRes.map((r: any) => String(r.name).toLowerCase());

    const matched = jobSkillsRes.filter(js => userSkills.includes(String(js.name).toLowerCase())).map(js => js.name);
    const missing = jobSkillsRes.filter(js => !userSkills.includes(String(js.name).toLowerCase())).map(js => js.name);
    const score = jobSkills.length > 0 ? Math.round((matched.length / jobSkills.length) * 100) : 0;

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
