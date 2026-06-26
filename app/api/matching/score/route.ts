export const runtime = 'nodejs';
export const maxDuration = 60;

import { NextResponse } from 'next/server';
import { getCurrentUser, requireRole } from '@backend/lib/auth/get-user';
import {
  getJobById,
  getProfileEmbedding,
  refreshUserProfileEmbedding,
  refreshJobEmbedding,
  computeMatchScore,
} from '@backend/lib/jobs/service';
import { sql } from '@backend/lib/db/client';

export async function GET(request: Request) {
  try {
    const user = requireRole(await getCurrentUser(), ['job_seeker', 'admin']);
    if (!user) {
      return NextResponse.json({ error: 'Job seeker access required' }, { status: 403 });
    }

    const jobId = new URL(request.url).searchParams.get('jobId') || '';
    if (!jobId) {
      return NextResponse.json({ error: 'jobId required' }, { status: 400 });
    }

    const job = await getJobById(jobId);
    if (!job) {
      return NextResponse.json({ error: 'Job not found' }, { status: 404 });
    }

    // Ensure embeddings exist (blocking on detail page — user is waiting)
    let profileEmbedding = await getProfileEmbedding(user.id);
    if (!profileEmbedding) {
      profileEmbedding = await refreshUserProfileEmbedding(user.id);
    }

    const jobRow = await sql`SELECT "jobEmbedding" FROM jobs WHERE id = ${jobId}`;
    let jobEmbeddingJson = jobRow[0]?.jobEmbedding as string | null;
    if (!jobEmbeddingJson) {
      await refreshJobEmbedding(jobId);
      const refreshed = await sql`SELECT "jobEmbedding" FROM jobs WHERE id = ${jobId}`;
      jobEmbeddingJson = refreshed[0]?.jobEmbedding as string | null;
    }

    // Use the single shared scoring function — guarantees same result as dashboard
    const matchScore = await computeMatchScore(user.id, jobId, {
      profileEmbedding,
      jobEmbeddingJson,
    });

    return NextResponse.json({ jobId, matchScore });
  } catch (error) {
    console.error('Match score error:', error);
    return NextResponse.json({ error: 'Failed to calculate match score' }, { status: 500 });
  }
}
