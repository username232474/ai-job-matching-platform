import { neon } from '@neondatabase/serverless';
import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import jwt from 'jsonwebtoken';

const sql = neon(process.env.DATABASE_URL!);
const JWT_SECRET = process.env.JWT_SECRET || 'your-secret-key';

interface JwtPayload {
  id: number;
  email: string;
  name: string;
  role: string;
}

async function getCurrentUser(): Promise<JwtPayload | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get('auth_token')?.value;
  if (!token) return null;
  try {
    return jwt.verify(token, JWT_SECRET) as JwtPayload;
  } catch {
    return null;
  }
}

export async function GET() {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const profile = await sql`
      SELECT * FROM job_seeker_profiles WHERE user_id = ${user.id}
    `;

    const skills = await sql`
      SELECT s.*, us.proficiency, us.years_of_experience
      FROM user_skills us
      JOIN skills s ON us.skill_id = s.id
      WHERE us.user_id = ${user.id}
    `;

    const workExperience = await sql`
      SELECT * FROM work_experiences WHERE user_id = ${user.id} ORDER BY start_date DESC
    `;

    const education = await sql`
      SELECT * FROM education WHERE user_id = ${user.id} ORDER BY start_date DESC
    `;

    return NextResponse.json({
      user: { id: user.id, email: user.email, name: user.name, role: user.role },
      profile: profile[0] || {},
      skills,
      workExperience,
      education
    });
  } catch {
    return NextResponse.json({ error: 'Failed to fetch profile' }, { status: 500 });
  }
}

export async function PUT(request: Request) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { bio, location, githubUrl, linkedinUrl, portfolioUrl, hasNoExperience } = await request.json();

    await sql`
      UPDATE job_seeker_profiles
      SET bio = ${bio || null},
          location = ${location || null},
          github_url = ${githubUrl || null},
          linkedin_url = ${linkedinUrl || null},
          portfolio_url = ${portfolioUrl || null},
          has_no_experience = ${hasNoExperience || false},
          updated_at = NOW()
      WHERE user_id = ${user.id}
    `;

    return NextResponse.json({ success: true });
  } catch {
    return NextResponse.json({ error: 'Failed to update profile' }, { status: 500 });
  }
}
