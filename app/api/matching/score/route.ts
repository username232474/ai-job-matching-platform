export const runtime = 'nodejs';
export const maxDuration = 60;

import { NextResponse } from 'next/server';
import { getCurrentUser, requireRole } from '@backend/lib/auth/get-user';
import {
  getJobEmbedding,
  refreshUserProfileEmbedding,
  refreshJobEmbedding,
  getJobById,
  getProfileEmbedding,
} from '@backend/lib/jobs/service';
import { cosineSimilarity, toMatchScore } from '@backend/lib/matching/similarity';
import { generateEmbedding, embeddingToJson } from '@backend/lib/matching/embeddings';
import { neon } from '@neondatabase/serverless';

const sql = neon(process.env.DATABASE_URL!);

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

    let jobEmbedding = await getJobEmbedding(jobId);
    if (!jobEmbedding) {
      await refreshJobEmbedding(jobId);
      jobEmbedding = await getJobEmbedding(jobId);
    }

    let profileEmbedding = await getProfileEmbedding(user.id);
    if (!profileEmbedding) {
      profileEmbedding = await refreshUserProfileEmbedding(user.id);
    }

    if (!jobEmbedding) {
      const text = `${job.title} ${job.description}`;
      jobEmbedding = await generateEmbedding(text);
      await sql`
        UPDATE jobs SET "jobEmbedding" = ${embeddingToJson(jobEmbedding)} WHERE id = ${jobId}
      `;
    }

    const matchScore = toMatchScore(cosineSimilarity(profileEmbedding, jobEmbedding));

    return NextResponse.json({ jobId, matchScore });
  } catch (error) {
    console.error('Match score error:', error);
    return NextResponse.json({ error: 'Failed to calculate match score' }, { status: 500 });
  }
}
