import { NextRequest, NextResponse } from 'next/server';
import { neon } from '@neondatabase/serverless';

export const runtime = 'nodejs';

const sql = neon(process.env.DATABASE_URL!);

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const days = Math.min(90, Math.max(7, parseInt(searchParams.get('days') ?? '30', 10)));

  try {
    // Skills trending by demand in recent job postings
    const trending = await sql`
      WITH current_period AS (
        SELECT s.name as skill_name, COUNT(DISTINCT j.id) as current_count,
               AVG(j."salaryMin") as avg_salary_min, AVG(j."salaryMax") as avg_salary_max
        FROM jobs j
        JOIN job_skills js ON js."jobId" = j.id
        JOIN skills s ON s.id = js."skillId"
        WHERE j."createdAt" > NOW() - (${days} || ' days')::interval
          AND j."isActive" = true
        GROUP BY s.name
      ),
      previous_period AS (
        SELECT s.name as skill_name, COUNT(DISTINCT j.id) as prev_count
        FROM jobs j
        JOIN job_skills js ON js."jobId" = j.id
        JOIN skills s ON s.id = js."skillId"
        WHERE j."createdAt" BETWEEN NOW() - (${days * 2} || ' days')::interval
                                  AND NOW() - (${days} || ' days')::interval
        GROUP BY s.name
      )
      SELECT
        c.skill_name,
        c.current_count as demand,
        COALESCE(p.prev_count, 0) as previous_demand,
        CASE
          WHEN COALESCE(p.prev_count, 0) = 0 THEN 100
          ELSE ROUND(((c.current_count - p.prev_count)::float / p.prev_count * 100)::numeric, 1)
        END as growth_pct,
        COALESCE(ROUND(c.avg_salary_min::numeric), 0) as avg_salary_min,
        COALESCE(ROUND(c.avg_salary_max::numeric), 0) as avg_salary_max
      FROM current_period c
      LEFT JOIN previous_period p ON p.skill_name = c.skill_name
      WHERE c.current_count >= 1
      ORDER BY growth_pct DESC, demand DESC
      LIMIT 20
    `;

    // Also get top skills by absolute demand (separate query)
    const topByDemand = await sql`
      SELECT s.name as skill_name, COUNT(DISTINCT j.id) as demand
      FROM jobs j
      JOIN job_skills js ON js."jobId" = j.id
      JOIN skills s ON s.id = js."skillId"
      WHERE j."isActive" = true
      GROUP BY s.name
      ORDER BY demand DESC
      LIMIT 15
    `;

    // Salary ranges by job type
    const salaryByType = await sql`
      SELECT "jobType",
             ROUND(AVG("salaryMin")::numeric) as avg_min,
             ROUND(AVG("salaryMax")::numeric) as avg_max,
             COUNT(*) as job_count
      FROM jobs
      WHERE "isActive" = true AND "salaryMin" IS NOT NULL AND "salaryMax" IS NOT NULL
      GROUP BY "jobType"
      ORDER BY avg_max DESC
    `;

    // Jobs posted per day for the last 30 days (volume trend)
    const volumeTrend = await sql`
      SELECT DATE_TRUNC('day', "createdAt")::date as date, COUNT(*) as count
      FROM jobs
      WHERE "createdAt" > NOW() - INTERVAL '30 days'
      GROUP BY DATE_TRUNC('day', "createdAt")
      ORDER BY date ASC
    `;

    return NextResponse.json({
      trendingSkills: trending.map((s) => ({
        name: s.skill_name,
        demand: Number(s.demand),
        previousDemand: Number(s.previous_demand),
        growthPercent: Number(s.growth_pct),
        salaryEstimate: {
          min: Number(s.avg_salary_min),
          max: Number(s.avg_salary_max),
          average: Math.round((Number(s.avg_salary_min) + Number(s.avg_salary_max)) / 2),
        },
      })),
      topSkillsByDemand: topByDemand.map((s) => ({
        name: s.skill_name,
        demand: Number(s.demand),
      })),
      salaryByJobType: salaryByType,
      volumeTrend,
      generatedAt: new Date().toISOString(),
      periodDays: days,
    });
  } catch (error) {
    console.error('Market insights error:', error);
    return NextResponse.json({ error: 'Failed to fetch market insights' }, { status: 500 });
  }
}
