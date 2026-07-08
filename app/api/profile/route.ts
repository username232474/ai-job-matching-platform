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
      const rows = await sql`SELECT * FROM employer_profiles WHERE "userId" = ${user.id}`;
      const p = rows[0] ?? {};
      return NextResponse.json({
        user: { id: user.id, email: user.email, name: user.name, role: user.role },
        profile: {
          companyName: p.companyName,
          companySize: p.companySize,
          industry:    p.industry,
          website:     p.website,
          logo:        p.logo,
          description: p.description,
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
        id,
        bio, location, phone, website,
        "githubUrl", "linkedinUrl",
        "salaryMin", "salaryMax",
        "jobType", "workMode", "experienceLevel",
        "isAnonymous", "resumeUrl", "profileComplete"
      FROM job_seeker_profiles
      WHERE "userId" = ${user.id}
    `;
    const profile = profileRows[0] ?? {};

    // Skills via job_seeker_skills (jobSeekerId = profile.id)
    let skills: unknown[] = [];
    try {
      const profileId = profileRows[0]?.id;
      if (profileId) {
        skills = await sql`
          SELECT
            jss.id,
            jss."skillId",
            s.name,
            jss.proficiency,
            jss."yearsOfExperience",
            jss."yearsOfExperience" AS years_of_experience
          FROM job_seeker_skills jss
          JOIN skills s ON s.id = jss."skillId"
          WHERE jss."jobSeekerId" = ${profileId}
          ORDER BY s.name
        `;
      }
    } catch (e) {
      console.error('Skills fetch error:', e);
      skills = [];
    }

    // Work experience — jobSeekerId references job_seeker_profiles.id (not user.id)
    let workExperience: unknown[] = [];
    try {
      workExperience = await sql`
        SELECT we.* FROM work_experiences we
        JOIN job_seeker_profiles jsp ON jsp.id = we."jobSeekerId"
        WHERE jsp."userId" = ${user.id}
        ORDER BY we."startDate" DESC
      `;
    } catch { workExperience = []; }

    // Education
    let education: unknown[] = [];
    try {
      education = await sql`
        SELECT * FROM education WHERE "userId" = ${user.id} ORDER BY "startDate" DESC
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
      const existing = await sql`SELECT id FROM employer_profiles WHERE "userId" = ${user.id} LIMIT 1`;
      if (existing.length > 0) {
        await sql`
          UPDATE employer_profiles SET
            "companyName" = ${companyName || user.name},
            "companySize" = ${companySize || null},
            industry      = ${industry || null},
            website       = ${website || null},
            logo          = ${logo || null},
            description   = ${description || null},
            location      = ${location || null},
            "updatedAt"   = NOW()
          WHERE "userId" = ${user.id}
        `;
      } else {
        const { newId } = await import('@backend/lib/db/ids');
        await sql`
          INSERT INTO employer_profiles (id, "userId", "companyName", "companySize", industry, website, logo, description, location, "createdAt", "updatedAt")
          VALUES (${newId('emp')}, ${user.id}, ${companyName || user.name}, ${companySize || null}, ${industry || null}, ${website || null}, ${logo || null}, ${description || null}, ${location || null}, NOW(), NOW())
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
      isAnonymous, resumeUrl,
    } = body;

    // Validate salary values
    const parsedMin = salaryMin != null ? Number(salaryMin) : null;
    const parsedMax = salaryMax != null ? Number(salaryMax) : null;
    if (parsedMin !== null && parsedMin < 0) {
      return NextResponse.json({ error: 'Minimum salary cannot be negative' }, { status: 400 });
    }
    if (parsedMax !== null && parsedMax < 0) {
      return NextResponse.json({ error: 'Maximum salary cannot be negative' }, { status: 400 });
    }
    if (parsedMin !== null && parsedMax !== null && parsedMin > parsedMax) {
      return NextResponse.json({ error: 'Maximum salary must be greater than or equal to minimum salary' }, { status: 400 });
    }

    const seekerProfile = await sql`SELECT id FROM job_seeker_profiles WHERE "userId" = ${user.id} LIMIT 1`;
    const profileId = seekerProfile[0]?.id;

    let skillsCount = 0;
    if (profileId) {
      const [sc] = await sql`SELECT COUNT(*)::int AS c FROM job_seeker_skills WHERE "jobSeekerId" = ${profileId}`.catch(() => [{ c: 0 }]);
      skillsCount = Number((sc as { c: number }).c ?? 0);
    }
    const [ec] = await sql`
      SELECT COUNT(*)::int AS c FROM work_experiences we
      JOIN job_seeker_profiles jsp ON jsp.id = we."jobSeekerId"
      WHERE jsp."userId" = ${user.id}
    `.catch(() => [{ c: 0 }]);
    const expCount = Number((ec as { c: number }).c ?? 0);

    let points = 20;
    if (bio?.trim())                    points += 15;
    if (location?.trim())               points += 10;
    if (phone?.trim())                  points += 5;
    if (resumeUrl?.trim())              points += 20;
    if (githubUrl?.trim() || linkedinUrl?.trim()) points += 10;
    if (jobType || workMode || experienceLevel)   points += 10;
    if (skillsCount >= 1)               points += 5;
    if (skillsCount >= 3)               points += 5;
    if (expCount >= 1)                  points += 10;
    const completeness = Math.min(100, points);

    if (!profileId) {
      const { newId } = await import('@backend/lib/db/ids');
      await sql`
        INSERT INTO job_seeker_profiles (
          id, "userId", bio, location, phone, website,
          "githubUrl", "linkedinUrl",
          "salaryMin", "salaryMax",
          "jobType", "workMode", "experienceLevel",
          "isAnonymous", "resumeUrl", "profileComplete",
          "createdAt", "updatedAt"
        ) VALUES (
          ${newId('jsp')}, ${user.id},
          ${bio || null}, ${location || null}, ${phone || null}, ${website || null},
          ${githubUrl || null}, ${linkedinUrl || null},
          ${parsedMin},
          ${parsedMax},
          ${jobType || null}, ${workMode || null}, ${experienceLevel || null},
          ${isAnonymous === true}, ${resumeUrl || null}, ${completeness},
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
          "githubUrl"      = ${githubUrl || null},
          "linkedinUrl"    = ${linkedinUrl || null},
          "salaryMin"      = ${parsedMin},
          "salaryMax"      = ${parsedMax},
          "jobType"        = ${jobType || null},
          "workMode"       = ${workMode || null},
          "experienceLevel" = ${experienceLevel || null},
          "isAnonymous"    = ${isAnonymous === true},
          "resumeUrl"      = ${resumeUrl || null},
          "profileComplete" = ${completeness},
          "updatedAt"      = NOW()
        WHERE "userId" = ${user.id}
      `;
    }

    refreshUserProfileEmbedding(user.id).catch(() => {});
    return NextResponse.json({ success: true, profileComplete: completeness });
  } catch (error) {
    console.error('Profile PUT error:', error);
    return NextResponse.json({ error: 'Failed to update profile', details: String(error) }, { status: 500 });
  }
}
