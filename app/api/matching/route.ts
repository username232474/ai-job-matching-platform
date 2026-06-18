export const runtime = 'nodejs';

import { neon } from '@neondatabase/serverless';
import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import jwt from 'jsonwebtoken';
import { getUserSkillNames } from '@backend/lib/skills/queries';

const sql = neon(process.env.DATABASE_URL!);
const SECRET = process.env.JWT_SECRET || 'secret';

async function getUser() {
  const token = (await cookies()).get('auth_token')?.value;
  if (!token) return null;
  try { return jwt.verify(token, SECRET) as { id: string; role: string }; }
  catch { return null; }
}

export async function GET(req: Request) {
  const user = await getUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { searchParams } = new URL(req.url);
  const jobId = searchParams.get('jobId');
  if (!jobId) return NextResponse.json({ error: 'jobId required' }, { status: 400 });

  // Get job skills — camelCase columns
  const jobSkillsRes = await sql`
    SELECT s.name FROM job_skills js
    JOIN skills s ON s.id = js."skillId"
    WHERE js."jobId" = ${jobId}
  `.catch(() => []);

  const jobSkills = jobSkillsRes.map((r: { name: unknown }) => String(r.name).toLowerCase());
  const userSkills = (await getUserSkillNames(user.id)).map((name) => name.toLowerCase());

  const matched   = jobSkills.filter((s) => userSkills.some(
    (us) => us === s || us.includes(s) || s.includes(us)
  ));
  const missing   = jobSkills.filter((s) => !matched.includes(s));
  const matchPct  = jobSkills.length > 0
    ? Math.round((matched.length / jobSkills.length) * 100)
    : 0;

  return NextResponse.json({
    match: {
      score: matchPct,
      matchingSkills: matched,
      missingSkills: missing,
      totalJobSkills: jobSkills.length,
      totalUserSkills: userSkills.length,
    },
  });
}
