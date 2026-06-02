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

    // Get all jobs
    const jobs = await sql`
      SELECT id, title, created_at, is_active 
      FROM jobs 
      WHERE employer_id = ${user.id}
    `;

    // Get all applications
    const applications = await sql`
      SELECT a.*, j.title as job_title
      FROM applications a
      JOIN jobs j ON a.job_id = j.id
      WHERE j.employer_id = ${user.id}
    `;

    const totalJobs = jobs.length;
    const totalApplications = applications.length;
    const activeJobs = jobs.filter(j => j.is_active).length;
    
    // Applications by status
    const statusCounts = {
      applied: applications.filter(a => a.status === 'applied').length,
      reviewed: applications.filter(a => a.status === 'reviewed').length,
      shortlisted: applications.filter(a => a.status === 'shortlisted').length,
      hired: applications.filter(a => a.status === 'hired').length,
      rejected: applications.filter(a => a.status === 'rejected').length,
    };

    // Average match score
    const avgMatchScore = applications.length > 0
      ? applications.reduce((sum, a) => sum + (parseFloat(a.match_score) || 0), 0) / applications.length
      : 0;

    // Applications over time (last 30 days)
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
    
    const applicationsOverTime = [];
    for (let i = 0; i < 30; i++) {
      const date = new Date();
      date.setDate(date.getDate() - i);
      const count = applications.filter(a => 
        new Date(a.applied_at).toDateString() === date.toDateString()
      ).length;
      applicationsOverTime.unshift({ date: date.toISOString().split('T')[0], count });
    }

    // Top performing jobs
    const jobPerformance = jobs.map(job => ({
      id: job.id,
      title: job.title,
      applicationCount: applications.filter(a => a.job_id === job.id).length,
      hireCount: applications.filter(a => a.job_id === job.id && a.status === 'hired').length,
    })).sort((a, b) => b.applicationCount - a.applicationCount).slice(0, 5);

    // Hiring funnel conversion rates
    const conversionRates = {
      appliedToReviewed: statusCounts.applied > 0 
        ? Math.round((statusCounts.reviewed / statusCounts.applied) * 100) : 0,
      reviewedToShortlisted: statusCounts.reviewed > 0
        ? Math.round((statusCounts.shortlisted / statusCounts.reviewed) * 100) : 0,
      shortlistedToHired: statusCounts.shortlisted > 0
        ? Math.round((statusCounts.hired / statusCounts.shortlisted) * 100) : 0,
      overall: totalApplications > 0
        ? Math.round((statusCounts.hired / totalApplications) * 100) : 0,
    };

    // Time to hire (average days)
    const hiredApplications = applications.filter(a => a.status === 'hired');
    const timeToHire = hiredApplications.length > 0
      ? hiredApplications.reduce((sum, a) => {
          const appliedDate = new Date(a.applied_at);
          const hiredDate = new Date(a.updated_at);
          const days = Math.ceil((hiredDate.getTime() - appliedDate.getTime()) / (1000 * 60 * 60 * 24));
          return sum + days;
        }, 0) / hiredApplications.length
      : 0;

    return NextResponse.json({
      success: true,
      analytics: {
        summary: {
          totalJobs,
          activeJobs,
          totalApplications,
          avgMatchScore: Math.round(avgMatchScore),
          conversionRate: conversionRates.overall,
          timeToHire: Math.round(timeToHire),
        },
        statusBreakdown: statusCounts,
        conversionRates,
        applicationsOverTime,
        topJobs: jobPerformance,
        recentActivity: {
          recentApplications: applications.slice(0, 5).map(a => ({
            jobTitle: a.job_title,
            status: a.status,
            date: a.applied_at,
            matchScore: a.match_score,
          })),
        },
      }
    });
  } catch (error) {
    console.error('Analytics error:', error);
    return NextResponse.json({ error: 'Failed to fetch analytics' }, { status: 500 });
  }
}
