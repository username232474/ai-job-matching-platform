import { neon } from '@neondatabase/serverless';
import { NextResponse } from 'next/server';
import { getCurrentUser } from '@backend/lib/auth/get-user';

const sql = neon(process.env.DATABASE_URL!);

export async function GET() {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const skills = await sql`
      SELECT s.name, COUNT(*)::int as demand
      FROM job_skills js
      JOIN skills s ON s.id = js."skillId"
      JOIN jobs j ON j.id = js."jobId" AND j."isActive" = true
      GROUP BY s.name
      ORDER BY demand DESC
      LIMIT 10
    `;

    const jobs = await sql`
      SELECT COUNT(*)::int as count FROM jobs WHERE "isActive" = true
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
