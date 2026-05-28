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
  const token = cookieStore.get('auth_token')?.value;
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
        SELECT * FROM employer_profiles WHERE "userId" = ${user.id}
      `;
      return NextResponse.json({
        user: { id: user.id, email: user.email, name: user.name, role: user.role },
        profile: profile[0] || {},
        skills: [],
        workExperience: [],
        education: []
      });
    }

    const profileRows = await sql`
      SELECT * FROM job_seeker_profiles WHERE "userId" = ${user.id}
    `;
    const profile = profileRows[0] || {};

    let skills: any[] = [];
    if (profile.id) {
      skills = await sql`
        SELECT jss.id, s.name, jss.proficiency, jss."yearsOfExperience" as years_of_experience
        FROM job_seeker_skills jss
        JOIN skills s ON s.id = jss."skillId"
        WHERE jss."jobSeekerId" = ${profile.id}
      `;
    }

    const workExperience = await sql`
      SELECT * FROM work_experiences WHERE "jobSeekerId" = ${user.id} ORDER BY "startDate" DESC
    `;

    const education = await sql`
      SELECT * FROM education WHERE "jobSeekerId" = ${user.id} ORDER BY "startDate" DESC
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

// PUT - Update profile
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
        SET "companyName" = ${companyName || user.name},
            "companySize" = ${companySize || null},
            industry = ${industry || null},
            website = ${website || null},
            logo = ${logo || null},
            description = ${description || null},
            location = ${location || null},
            "updatedAt" = NOW()
        WHERE "userId" = ${user.id}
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
    const jspRows = await sql`SELECT id FROM job_seeker_profiles WHERE "userId" = ${user.id}`;
    const jspId = jspRows[0]?.id;
    const skillsCount = jspId ? (await sql`SELECT COUNT(*)::int as c FROM job_seeker_skills WHERE "jobSeekerId" = ${jspId}`)[0].c : 0;
    const expCount = (await sql`SELECT COUNT(*)::int as c FROM work_experiences WHERE "jobSeekerId" = ${user.id}`)[0].c;
    const eduCount = (await sql`SELECT COUNT(*)::int as c FROM education WHERE "jobSeekerId" = ${user.id}`)[0].c;

    let points = 20; // 20% base for registration
    if (bio) points += 10;
    if (location) points += 10;
    if (phone) points += 5;
    if (resumeUrl) points += 15;
    if (githubUrl || linkedinUrl) points += 10;
    if (jobType || workMode || experienceLevel) points += 10;
    if (skillsCount > 0) points += 10;
    if (expCount > 0) points += 5;
    if (eduCount > 0) points += 5;
    const completeness = Math.min(100, points);

    await sql`
      UPDATE job_seeker_profiles
      SET bio = ${bio || null},
          location = ${location || null},
          phone = ${phone || null},
          website = ${website || null},
          "githubUrl" = ${githubUrl || null},
          "linkedinUrl" = ${linkedinUrl || null},
          "salaryMin" = ${salaryMin != null ? parseFloat(salaryMin) : null},
          "salaryMax" = ${salaryMax != null ? parseFloat(salaryMax) : null},
          "jobType" = ${jobType || null},
          "workMode" = ${workMode || null},
          "experienceLevel" = ${experienceLevel || null},
          "isAnonymous" = ${isAnonymous === true},
          "resumeUrl" = ${resumeUrl || null},
          "profileComplete" = ${completeness},
          "updatedAt" = NOW()
      WHERE "userId" = ${user.id}
    `;

    // Enqueue profile embedding refresh through the queue stub
    try {
      const { enqueueEmbeddingJob } = await import('@/lib/queues/embedding-queue');
      await enqueueEmbeddingJob({ type: 'profile', id: user.id });
    } catch (e) {
      console.warn('Embedding queue failed during profile update', e);
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Profile update error:', error);
    return NextResponse.json({ error: 'Failed to update profile' }, { status: 500 });
  }
}

