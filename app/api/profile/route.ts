/**
 * Profile API — GET and PUT
 * All column names match the Drizzle schema (camelCase, quoted by Neon driver).
 * Live DB was created with drizzle-kit push — uses "userId", "githubUrl" etc.
 */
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
      return NextResponse.json({
        user: { id: user.id, email: user.email, name: user.name, role: user.role },
        profile: rows[0] ? {
          companyName: rows[0].companyName,
          companySize: rows[0].companySize,
          industry: rows[0].industry,
          website: rows[0].website,
          logo: rows[0].logo,
          description: rows[0].description,
          location: rows[0].location,
        } : {},
        skills: [],
        workExperience: [],
        education: [],
      });
    }

    // ── Job Seeker ──────────────────────────────────────────────────────────
    // All columns ARE camelCase in the live DB (Drizzle push)
    const profileRows = await sql`
      SELECT
        bio, location, phone, website,
        "githubUrl", "linkedinUrl",
        "salaryMin", "salaryMax",
        "jobType", "workMode", "experienceLevel",
        "isAnonymous", "resumeUrl", "profileComplete"
      FROM job_seeker_profiles WHERE "userId" = ${user.id}
    `;
    const profile = profileRows[0] ?? {};

    // Skills — via job_seeker_skills joined to job_seeker_profiles
    let skills: unknown[] = [];
    try {
      skills = await sql`
        SELECT jss.id, s.id AS "skillId", s.name, jss.proficiency, jss."yearsOfExperience"
        FROM job_seeker_skills jss
        JOIN skills s ON s.id = jss."skillId"
        JOIN job_seeker_profiles jsp ON jsp.id = jss."jobSeekerId"
        WHERE jsp."userId" = ${user.id}
        ORDER BY s.name
      `;
    } catch { skills = []; }

    // Work experience — jobSeekerId stores user.id directly
    let workExperience: unknown[] = [];
    try {
      workExperience = await sql`
        SELECT * FROM work_experiences WHERE "jobSeekerId" = ${user.id}
        ORDER BY "startDate" DESC
      `;
    } catch { workExperience = []; }

    // Education — jobSeekerId also references the profile id
    let education: unknown[] = [];
    try {
      const profileIdForEdu = profileRows[0] ? await sql`SELECT id FROM job_seeker_profiles WHERE "userId" = ${user.id}` : [];
      const pid = (profileIdForEdu as Array<{id: string}>)[0]?.id;
      if (pid) {
        education = await sql`
          SELECT * FROM education WHERE "jobSeekerId" = ${pid}
          ORDER BY "startDate" DESC
        `;
      }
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
      const { newId } = await import('@backend/lib/db/ids');
      // Upsert — creates the row if missing (handles accounts registered before profile was set up)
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
        const epId = newId('emp');
        await sql`
          INSERT INTO employer_profiles (id, "userId", "companyName", "companySize", industry, website, logo, description, location, "createdAt", "updatedAt")
          VALUES (${epId}, ${user.id}, ${companyName || user.name}, ${companySize || null}, ${industry || null}, ${website || null}, ${logo || null}, ${description || null}, ${location || null}, NOW(), NOW())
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

    // Count related records for completeness score
    const seekerProfile = await sql`SELECT id FROM job_seeker_profiles WHERE "userId" = ${user.id}`;
    const profileId = seekerProfile[0]?.id;

    let skillsCount = 0;
    let expCount = 0;
    if (profileId) {
      const [sc, ec] = await Promise.all([
        sql`SELECT COUNT(*)::int AS c FROM job_seeker_skills WHERE "jobSeekerId" = ${profileId}`.catch(() => [{ c: 0 }]),
        sql`SELECT COUNT(*)::int AS c FROM work_experiences WHERE "jobSeekerId" = ${profileId}`.catch(() => [{ c: 0 }]),
      ]);
      skillsCount = Number((sc[0] as { c: number }).c ?? 0);
      expCount    = Number((ec[0] as { c: number }).c ?? 0);
    }

    let points = 20;
    if (bio?.trim())      points += 10;
    if (location?.trim()) points += 10;
    if (phone?.trim())    points += 5;
    if (resumeUrl?.trim()) points += 15;
    if (githubUrl || linkedinUrl) points += 10;
    if (jobType || workMode || experienceLevel) points += 10;
    if (skillsCount > 0)  points += 10;
    if (expCount > 0)     points += 10;
    const completeness = Math.min(100, points);

    if (!profileId) {
      // Create profile (new user)
      const { newId } = await import('@backend/lib/db/ids');
      const id = newId('jsp');
      await sql`
        INSERT INTO job_seeker_profiles (
          id, "userId", bio, location, phone, website,
          "githubUrl", "linkedinUrl",
          "salaryMin", "salaryMax",
          "jobType", "workMode", "experienceLevel",
          "isAnonymous", "resumeUrl", "profileComplete",
          "createdAt", "updatedAt"
        ) VALUES (
          ${id}, ${user.id},
          ${bio || null}, ${location || null}, ${phone || null}, ${website || null},
          ${githubUrl || null}, ${linkedinUrl || null},
          ${salaryMin != null ? Number(salaryMin) : null},
          ${salaryMax != null ? Number(salaryMax) : null},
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
          "salaryMin"      = ${salaryMin != null ? Number(salaryMin) : null},
          "salaryMax"      = ${salaryMax != null ? Number(salaryMax) : null},
          "jobType"        = ${jobType || null},
          "workMode"       = ${workMode || null},
          "experienceLevel"= ${experienceLevel || null},
          "isAnonymous"    = ${isAnonymous === true},
          "resumeUrl"      = ${resumeUrl || null},
          "profileComplete"= ${completeness},
          "updatedAt"      = NOW()
        WHERE "userId" = ${user.id}
      `;
    }

    // Re-generate profile embedding after bio/experience changes (non-blocking)
    refreshUserProfileEmbedding(user.id).catch(() => {});

    return NextResponse.json({ success: true, profileComplete: completeness });
  } catch (error) {
    console.error('Profile PUT error:', error);
    return NextResponse.json({ error: 'Failed to update profile', details: String(error) }, { status: 500 });
  }
}
