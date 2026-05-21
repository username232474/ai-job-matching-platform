import { neon } from '@neondatabase/serverless';
import { NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth/get-user';

const sql = neon(process.env.DATABASE_URL!);

/** Trending skills from active job postings (Day 16 market insights slice) */
export async function GET() {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const skills = await sql`
      SELECT s.name, COUNT(*)::int as demand
      FROM job_skills js
      JOIN skills s ON s.id = js.skill_id
      JOIN jobs j ON j.id = js.job_id AND j.is_active = true
      GROUP BY s.name
      ORDER BY demand DESC
      LIMIT 10
    `;

    const jobs = await sql`
      SELECT COUNT(*)::int as count FROM jobs WHERE is_active = true
    `;

    return NextResponse.json({
      trendingSkills: skills.map((s) => ({
        name: String(s.name),
        demand: Number(s.demand),
      })),
      activeJobs: Number(jobs[0]?.count ?? 0),
    });
  } catch (error) {
    console.error('Trending error:', error);
    return NextResponse.json({ error: 'Failed to fetch trending data' }, { status: 500 });
  }
}
