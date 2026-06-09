import { neon } from '@neondatabase/serverless';
import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import jwt from 'jsonwebtoken';

const sql = neon(process.env.DATABASE_URL!);
const JWT_SECRET = process.env.JWT_SECRET || 'your-secret-key-change-this';

interface JWTPayload {
  id: string;
  email: string;
  name: string;
  role: string;
}

async function getCurrentUser(): Promise<JWTPayload | null> {
  const cookieStore = await cookies();
  // Try multiple possible cookie names
  const token = cookieStore.get('auth_token')?.value ||
                cookieStore.get('token')?.value ||
                cookieStore.get('accessToken')?.value;
  if (!token) return null;
  try {
    return jwt.verify(token, JWT_SECRET) as JWTPayload;
  } catch {
    return null;
  }
}

// GET - Fetch user profile
export async function GET() {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const isEmp = user.role === 'employer' || user.role?.toUpperCase().includes('EMPLOYER');
    
    if (isEmp) {
      const profile = await sql`
        SELECT * FROM employer_profiles WHERE user_id = ${user.id}
      `;
      return NextResponse.json({
        user: { id: user.id, email: user.email, name: user.name, role: user.role },
        profile: profile[0] || {},
        skills: [],
        workExperience: [],
        education: []
      });
    }

    // Candidate profile
    const profileRows = await sql`
      SELECT * FROM job_seeker_profiles WHERE user_id = ${user.id}
    `;
    const profile = profileRows[0] || {};

    let skills: any[] = [];
    try {
      skills = await sql`
        SELECT us.id, s.name, s.category
        FROM user_skills us
        JOIN skills s ON s.id = us.skill_id
        WHERE us.user_id = ${user.id}
      `;
    } catch { skills = []; }

    const workExperience = await sql`
      SELECT * FROM work_experiences WHERE user_id = ${user.id} ORDER BY start_date DESC
    `;

    const education = await sql`
      SELECT * FROM education WHERE user_id = ${user.id} ORDER BY start_date DESC
    `;

    return NextResponse.json({
      user: { id: user.id, email: user.email, name: user.name, role: user.role },
      profile,
      skills,
      workExperience,
      education
    });
  } catch (error) {
    console.error('Profile fetch error:', error);
    return NextResponse.json({ error: 'Failed to fetch profile' }, { status: 500 });
  }
}

// PUT - Update profile (FIXED)
export async function PUT(request: Request) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const isEmp = user.role === 'employer' || user.role?.toUpperCase().includes('EMPLOYER');
    const body = await request.json();

    if (isEmp) {
      const { companyName, companySize, industry, website, logo, description, location } = body;
      await sql`
        UPDATE employer_profiles
        SET company_name = ${companyName || user.name},
            company_size = ${companySize || null},
            industry = ${industry || null},
            website = ${website || null},
            logo = ${logo || null},
            description = ${description || null},
            location = ${location || null},
            updated_at = NOW()
        WHERE user_id = ${user.id}
      `;
      return NextResponse.json({ success: true });
    }

    const { 
      bio, 
      location, 
      phone,
      website,
      githubUrl, 
      linkedinUrl,
      salaryMin,
      salaryMax,
      jobType,
      workMode,
      experienceLevel,
      isAnonymous,
      resumeUrl 
    } = body;

    // Recalculate completeness
    const skillsCount = (await sql`SELECT COUNT(*)::int as c FROM user_skills WHERE user_id = ${user.id}`.catch(() => [{ c: 0 }]))[0].c;
    const expCount = (await sql`SELECT COUNT(*)::int as c FROM work_experiences WHERE user_id = ${user.id}`)[0].c;
    const eduCount = (await sql`SELECT COUNT(*)::int as c FROM education WHERE user_id = ${user.id}`)[0].c;

    let points = 20; // 20% base for registration
    if (bio && bio.trim()) points += 10;
    if (location && location.trim()) points += 10;
    if (phone && phone.trim()) points += 5;
    if (resumeUrl && resumeUrl.trim()) points += 15;
    if (githubUrl || linkedinUrl) points += 10;
    if (jobType || workMode || experienceLevel) points += 10;
    if (skillsCount > 0) points += 10;
    if (expCount > 0) points += 5;
    if (eduCount > 0) points += 5;
    const completeness = Math.min(100, points);

    // Check if profile exists
    const existingProfile = await sql`
      SELECT id FROM job_seeker_profiles WHERE user_id = ${user.id}
    `;

    if (existingProfile.length === 0) {
      // Create profile if doesn't exist
      await sql`
        INSERT INTO job_seeker_profiles (
          user_id, bio, location, phone, website, github_url, linkedin_url,
          salary_min, salary_max, job_type, work_mode, experience_level,
          is_anonymous, resume_url, profile_complete, created_at, updated_at
        ) VALUES (
          ${user.id}, ${bio || null}, ${location || null}, ${phone || null},
          ${website || null}, ${githubUrl || null}, ${linkedinUrl || null},
          ${salaryMin != null ? parseFloat(salaryMin) : null},
          ${salaryMax != null ? parseFloat(salaryMax) : null},
          ${jobType || null}, ${workMode || null}, ${experienceLevel || null},
          ${isAnonymous === true}, ${resumeUrl || null}, ${completeness}, NOW(), NOW()
        )
      `;
    } else {
      // Update existing profile
      await sql`
        UPDATE job_seeker_profiles
        SET bio = ${bio || null},
            location = ${location || null},
            phone = ${phone || null},
            website = ${website || null},
            github_url = ${githubUrl || null},
            linkedin_url = ${linkedinUrl || null},
            salary_min = ${salaryMin != null ? parseFloat(salaryMin) : null},
            salary_max = ${salaryMax != null ? parseFloat(salaryMax) : null},
            job_type = ${jobType || null},
            work_mode = ${workMode || null},
            experience_level = ${experienceLevel || null},
            is_anonymous = ${isAnonymous === true},
            resume_url = ${resumeUrl || null},
            profile_complete = ${completeness},
            updated_at = NOW()
        WHERE user_id = ${user.id}
      `;
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Profile update error:', error);
    return NextResponse.json({ error: 'Failed to update profile' }, { status: 500 });
  }
}