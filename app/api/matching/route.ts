export const runtime = 'nodejs';

import { sql } from '@backend/lib/db/client';
import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import jwt from 'jsonwebtoken';
import { explainJobMatch } from '@backend/lib/matching/explain';

const SECRET = process.env.JWT_SECRET || 'secret';

async function getUser() {
  const token = (await cookies()).get('auth_token')?.value;
  if (!token) return null;
  try { return jwt.verify(token, SECRET) as { id: string; role: string }; }
  catch { return null; }
}

/**
 * GET /api/matching?jobId=xxx
 *
 * Returns the same match score and explanation produced by the jobs listing.
 * Previously this used a raw skill-only calculation which gave different numbers
 * to the listing page. Now both paths go through explainJobMatch().
 */
export async function GET(req: Request) {
  const user = await getUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { searchParams } = new URL(req.url);
  const jobId = searchParams.get('jobId');
  if (!jobId) return NextResponse.json({ error: 'jobId required' }, { status: 400 });

  // Fetch the job row so explainJobMatch can read the embedding column
  const jobRows = await sql`
    SELECT j.*, j."jobEmbedding"
    FROM jobs j
    WHERE j.id = ${jobId}
  `.catch(() => []);

  if (!jobRows.length) {
    return NextResponse.json({ error: 'Job not found' }, { status: 404 });
  }

  const explanation = await explainJobMatch(user.id, jobRows[0] as Record<string, unknown>);

  if (!explanation) {
    return NextResponse.json({ error: 'Could not compute match' }, { status: 500 });
  }

  return NextResponse.json({
    match: {
      score: explanation.matchScore,
      matchingSkills: explanation.matchingSkills,
      missingSkills: explanation.missingSkills,
      confidence: explanation.confidence,
      primaryReason: explanation.primaryReason,
      // legacy fields some UI components may still read
      totalJobSkills: explanation.matchingSkills.length + explanation.missingSkills.length,
    },
  });
}
