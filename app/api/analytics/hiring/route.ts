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

export async function GET() {
  try {
    const user = await getUser();
    if (!user || user.role !== 'employer') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Get hiring metrics
    const jobs = await sql`
      SELECT id, title, created_at FROM jobs WHERE employer_id = ${user.id}
    `;

    const applications = await sql`
      SELECT a.*, j.title as job_title
      FROM applications a
      JOIN jobs j ON a.job_id = j.id
      WHERE j.employer_id = ${user.id}
    `;

    const applicationsByStatus = {
      applied: applications.filter(a => a.status === 'applied').length,
      reviewed: applications.filter(a => a.status === 'reviewed').length,
      shortlisted: applications.filter(a => a.status === 'shortlisted').length,
      hired: applications.filter(a => a.status === 'hired').length,
      rejected: applications.filter(a => a.status === 'rejected').length,
    };

    const avgMatchScore = applications.length > 0
      ? applications.reduce((sum, a) => sum + (a.match_score || 0), 0) / applications.length
      : 0;

    return NextResponse.json({
      analytics: {
        totalJobs: jobs.length,
        totalApplications: applications.length,
        applicationsByStatus,
        averageMatchScore: Math.round(avgMatchScore),
        conversionRate: applications.length > 0 
          ? Math.round((applicationsByStatus.hired / applications.length) * 100)
          : 0,
        timeToHire: "15 days (average)",
      }
    });
  } catch (error) {
    return NextResponse.json({ error: 'Failed to fetch analytics' }, { status: 500 });
  }
}
