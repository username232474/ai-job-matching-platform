import { sql } from '@backend/lib/db/client';
import { NextResponse } from 'next/server';
import { getCurrentUser } from '@backend/lib/auth/get-user';
import { refreshUserProfileEmbedding } from '@backend/lib/jobs/service';

// GET — fetch user profile
export async function GET() {
  try {
    const user = await getCurrentUser();
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const isEmp = user.role === 'employer';

    if (isEmp) {
      const rows = await sql`SELECT * FROM employer_profiles WHERE user_id = ${user.id}`;
      const p = rows[0] ?? {};
      return NextResponse.json({
        user: { id: user.id, email: user.email, name: user.name, role: user.role },
        profile: {
          companyName: p.company_name,
          companySize: p.company_size,
          industry:    p.industry,
          website:     p.website,
          logo:        p.logo_url,
          description: p.company_description,
          location:    p.location,
        },
        skills: [],
        workExperience: [],
        education: [],
      });
    }

    // ── Job Seeker ──────────────────────────────────────────────────────────
    const profileRows = await sql`
      SELECT
        bio, location, phone, website,
        github_url       AS "githubUrl",
        linkedin_url     AS "linkedinUrl",
        salary_min       AS "salaryMin",
        salary_max       AS "salaryMax",
        job_type         AS "jobType",
        work_mode        AS "workMode",
        experience_level AS "experienceLevel",
        is_anonymous     AS "isAnonymous",
        resume_url       AS "resumeUrl",
        profile_complete AS "profileComplete",
        has_no_experience AS "hasNoExperience"
      FROM job_seeker_profiles
      WHERE user_id = ${user.id}
    `;
    const profile = profileRows[0] ?? {};

    // Skills — via user_skills table (user_id directly, no profile join needed)
    let skills: unknown[] = [];
    try {
      skills = await sql`
        SELECT us.id, us.skill_id AS "skillId", s.name, us.proficiency,
               us.years_of_experience AS "yearsOfExperience"
        FROM user_skills us
        JOIN skills s ON s.id = us.skill_id
        WHERE us.user_id = ${user.id}
        ORDER BY s.name
      `;
    } catch (e) {
      console.error('Skills fetch error:', e);
      skills = [];
    }

    // Work experience — user_id directly on work_experiences
    let workExperience: unknown[] = [];
    try {
      workExperience = await sql`
        SELECT * FROM work_experiences WHERE user_id = ${user.id} ORDER BY start_date DESC
      `;
    } catch { workExperience = []; }

    // Education — user_id directly on education
    let education: unknown[] = [];
    try {
      education = await sql`
        SELECT * FROM education WHERE user_id = ${user.id} ORDER BY start_date DESC
      `;
    } catch { education = []; }

    return NextResponse.json({
      user: { id: user.id, email: user.email, name: user.name, role: user.role },
      profile,
      skills,
      workExperience,
      education,
    });
  } catch (error) {
    console.error('Profile GET error:', error);
    return NextResponse.json({ error: 'Failed to fetch profile', details: String(error) }, { status: 500 });
  }
}

// PUT — update user profile
export async function PUT(request: Request) {
  try {
    const user = await getCurrentUser();
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const body = await request.json();
    const isEmp = user.role === 'employer';

    if (isEmp) {
      const { companyName, companySize, industry, website, logo, description, location } = body;
      const existing = await sql`SELECT id FROM employer_profiles WHERE user_id = ${user.id} LIMIT 1`;
      if (existing.length > 0) {
        await sql`
          UPDATE employer_profiles SET
            company_name        = ${companyName || user.name},
            company_size        = ${companySize || null},
            industry            = ${industry || null},
            website             = ${website || null},
            logo_url            = ${logo || null},
            company_description = ${description || null},
            location            = ${location || null},
            updated_at          = NOW()
          WHERE user_id = ${user.id}
        `;
      } else {
        await sql`
          INSERT INTO employer_profiles (user_id, company_name, company_size, industry, website, logo_url, company_description, location, created_at, updated_at)
          VALUES (${user.id}, ${companyName || user.name}, ${companySize || null}, ${industry || null}, ${website || null}, ${logo || null}, ${description || null}, ${location || null}, NOW(), NOW())
        `;
      }
      return NextResponse.json({ success: true });
    }

    // ── Job Seeker PUT ──────────────────────────────────────────────────────
    const {
      bio, location, phone, website,
      githubUrl, linkedinUrl,
      salaryMin, salaryMax,
      jobType, workMode, experienceLevel,
      isAnonymous, resumeUrl, hasNoExperience,
    } = body;

    const seekerProfile = await sql`SELECT id FROM job_seeker_profiles WHERE user_id = ${user.id} LIMIT 1`;
    const profileId = seekerProfile[0]?.id;

    let skillsCount = 0, expCount = 0;
    if (profileId) {
      const [sc] = await sql`SELECT COUNT(*)::int AS c FROM user_skills WHERE user_id = ${user.id}`.catch(() => [{ c: 0 }]);
      skillsCount = Number((sc as { c: number }).c ?? 0);
    }
    const [ec] = await sql`SELECT COUNT(*)::int AS c FROM work_experiences WHERE user_id = ${user.id}`.catch(() => [{ c: 0 }]);
    expCount = Number((ec as { c: number }).c ?? 0);

    let points = 20;                                        // base: registered
    if (bio?.trim())                    points += 15;       // bio filled
    if (location?.trim())               points += 10;       // location
    if (phone?.trim())                  points += 5;        // phone
    if (resumeUrl?.trim())              points += 20;       // resume uploaded
    if (githubUrl?.trim() || linkedinUrl?.trim()) points += 10; // links
    if (jobType || workMode || experienceLevel)  points += 10; // preferences
    if (skillsCount >= 1)               points += 5;        // has skills
    if (skillsCount >= 3)               points += 5;        // good skills count
    const completeness = Math.min(100, points);

    if (!profileId) {
      await sql`
        INSERT INTO job_seeker_profiles (
          user_id, bio, location, phone, website,
          github_url, linkedin_url,
          salary_min, salary_max,
          job_type, work_mode, experience_level,
          is_anonymous, resume_url, profile_complete,
          has_no_experience,
          created_at, updated_at
        ) VALUES (
          ${user.id},
          ${bio || null}, ${location || null}, ${phone || null}, ${website || null},
          ${githubUrl || null}, ${linkedinUrl || null},
          ${salaryMin != null ? Number(salaryMin) : null},
          ${salaryMax != null ? Number(salaryMax) : null},
          ${jobType || null}, ${workMode || null}, ${experienceLevel || null},
          ${isAnonymous === true}, ${resumeUrl || null}, ${completeness},
          ${hasNoExperience === true},
          NOW(), NOW()
        )
      `;
    } else {
      await sql`
        UPDATE job_seeker_profiles SET
          bio              = ${bio || null},
          location         = ${location || null},
          phone            = ${phone || null},
          website          = ${website || null},
          github_url       = ${githubUrl || null},
          linkedin_url     = ${linkedinUrl || null},
          salary_min       = ${salaryMin != null ? Number(salaryMin) : null},
          salary_max       = ${salaryMax != null ? Number(salaryMax) : null},
          job_type         = ${jobType || null},
          work_mode        = ${workMode || null},
          experience_level = ${experienceLevel || null},
          is_anonymous     = ${isAnonymous === true},
          resume_url       = ${resumeUrl || null},
          profile_complete = ${completeness},
          has_no_experience = ${hasNoExperience === true},
          updated_at       = NOW()
        WHERE user_id = ${user.id}
      `;
    }

    refreshUserProfileEmbedding(user.id).catch(() => {});
    return NextResponse.json({ success: true, profileComplete: completeness });
  } catch (error) {
    console.error('Profile PUT error:', error);
    return NextResponse.json({ error: 'Failed to update profile', details: String(error) }, { status: 500 });
  }
}
