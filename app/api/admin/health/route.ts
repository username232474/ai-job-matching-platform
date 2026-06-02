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
    if (!user || user.role !== 'admin') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Get system statistics
    const [totalUsers] = await sql`SELECT COUNT(*) as count FROM users`;
    const [totalJobs] = await sql`SELECT COUNT(*) as count FROM jobs`;
    const [totalApplications] = await sql`SELECT COUNT(*) as count FROM applications`;
    const [totalSkills] = await sql`SELECT COUNT(*) as count FROM skills`;
    
    const [avgMatchScore] = await sql`
      SELECT AVG(match_score) as avg FROM applications WHERE match_score IS NOT NULL
    `;

    // Get recent activity
    const recentUsers = await sql`
      SELECT id, name, email, role, created_at 
      FROM users 
      ORDER BY created_at DESC 
      LIMIT 10
    `;

    const recentJobs = await sql`
      SELECT j.id, j.title, u.name as employer, j.created_at
      FROM jobs j
      JOIN users u ON j.employer_id = u.id
      ORDER BY j.created_at DESC
      LIMIT 10
    `;

    const recentApplications = await sql`
      SELECT a.id, j.title as job_title, u.name as candidate, a.status, a.applied_at
      FROM applications a
      JOIN jobs j ON a.job_id = j.id
      JOIN users u ON a.seeker_id = u.id
      ORDER BY a.applied_at DESC
      LIMIT 10
    `;

    return NextResponse.json({
      success: true,
      stats: {
        totalUsers: parseInt(totalUsers.count),
        totalJobs: parseInt(totalJobs.count),
        totalApplications: parseInt(totalApplications.count),
        totalSkills: parseInt(totalSkills.count),
        avgMatchScore: Math.round(parseFloat(avgMatchScore?.avg || 0)),
      },
      recentActivity: {
        users: recentUsers,
        jobs: recentJobs,
        applications: recentApplications,
      },
      systemHealth: {
        database: 'healthy',
        api: 'healthy',
        aiQueue: 0,
        uptime: process.uptime(),
      },
    });
  } catch (error) {
    console.error('Health check error:', error);
    return NextResponse.json({ error: 'Failed to get system health' }, { status: 500 });
  }
}
