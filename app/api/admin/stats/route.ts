import { NextRequest, NextResponse } from 'next/server';
import { sql } from '@backend/lib/db/client';
import { cookies } from 'next/headers';
import jwt from 'jsonwebtoken';

const SECRET = process.env.JWT_SECRET || 'secret';

async function getAdminUser() {
  const token = (await cookies()).get('auth_token')?.value;
  if (!token) return null;
  try {
    const u = jwt.verify(token, SECRET) as { id: string; role: string };
    return u.role === 'admin' ? u : null;
  } catch { return null; }
}

export async function GET(request: NextRequest) {
  const admin = await getAdminUser();
  if (!admin) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  try {
    const [users] = await sql`SELECT COUNT(*) as count FROM users`;
    const [jobs] = await sql`SELECT COUNT(*) as count FROM jobs WHERE "isActive" = true`;
    const [totalJobs] = await sql`SELECT COUNT(*) as count FROM jobs`;
    const [applications] = await sql`SELECT COUNT(*) as count FROM applications`;
    const [seekers] = await sql`SELECT COUNT(*) as count FROM users WHERE role = 'job_seeker'`;
    const [employers] = await sql`SELECT COUNT(*) as count FROM users WHERE role = 'employer'`;
    const [admins] = await sql`SELECT COUNT(*) as count FROM users WHERE role = 'admin'`;
    const [embeddedProfiles] = await sql`SELECT COUNT(*) as count FROM job_seeker_profiles WHERE "profileEmbedding" IS NOT NULL`;
    const [embeddedJobs] = await sql`SELECT COUNT(*) as count FROM jobs WHERE "jobEmbedding" IS NOT NULL`;
    const [recentSignups] = await sql`SELECT COUNT(*) as count FROM users WHERE "createdAt" > NOW() - INTERVAL '7 days'`;
    const [recentJobs2] = await sql`SELECT COUNT(*) as count FROM jobs WHERE "createdAt" > NOW() - INTERVAL '7 days'`;
    const [recentApps] = await sql`SELECT COUNT(*) as count FROM applications WHERE "appliedAt" > NOW() - INTERVAL '7 days'`;

    const applicationsByStatus = await sql`
      SELECT status, COUNT(*) as count
      FROM applications
      GROUP BY status
      ORDER BY count DESC
    `;

    const topSkills = await sql`
      SELECT s.name, COUNT(*) as count
      FROM job_seeker_skills jss
      JOIN skills s ON s.id = jss."skillId"
      GROUP BY s.name
      ORDER BY count DESC
      LIMIT 10
    `.catch(() =>
      sql`
        SELECT s.name, COUNT(*) as count
        FROM user_skills us
        JOIN skills s ON s.id = us."skillId"
        GROUP BY s.name
        ORDER BY count DESC
        LIMIT 10
      `
    );

    const recentActivity = await sql`
      SELECT 'user' as type, name as label, "createdAt" as time FROM users ORDER BY "createdAt" DESC LIMIT 5
    `;

    return NextResponse.json({
      users: {
        total: parseInt(String(users.count), 10),
        seekers: parseInt(String(seekers.count), 10),
        employers: parseInt(String(employers.count), 10),
        admins: parseInt(String(admins.count), 10),
        newThisWeek: parseInt(String(recentSignups.count), 10),
      },
      jobs: {
        total: parseInt(String(totalJobs.count), 10),
        active: parseInt(String(jobs.count), 10),
        newThisWeek: parseInt(String(recentJobs2.count), 10),
      },
      applications: {
        total: parseInt(String(applications.count), 10),
        newThisWeek: parseInt(String(recentApps.count), 10),
        byStatus: applicationsByStatus,
      },
      ai: {
        embeddedProfiles: parseInt(String(embeddedProfiles.count), 10),
        embeddedJobs: parseInt(String(embeddedJobs.count), 10),
        coverageProfiles: Math.round((parseInt(String(embeddedProfiles.count), 10) / Math.max(1, parseInt(String(seekers.count), 10))) * 100),
        coverageJobs: Math.round((parseInt(String(embeddedJobs.count), 10) / Math.max(1, parseInt(String(totalJobs.count), 10))) * 100),
      },
      topSkills,
      recentActivity,
      collectedAt: new Date().toISOString(),
    });
  } catch (error) {
    console.error('Admin stats error:', error);
    return NextResponse.json({ error: 'Failed to fetch stats' }, { status: 500 });
  }
}
