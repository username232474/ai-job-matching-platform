import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import jwt from 'jsonwebtoken';
import { embeddings } from '@backend/lib/ai/embeddings';
import { getEmbeddingQueue, type EmbeddingJob } from '@backend/lib/queues';

const SECRET = process.env.JWT_SECRET || 'secret';

async function getUser() {
  const token = (await cookies()).get('auth_token')?.value;
  if (!token) return null;
  try {
    return jwt.verify(token, SECRET) as any;
  } catch {
    return null;
  }
}

export async function POST(request: Request) {
  const user = await getUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  try {
    const body = await request.json();
    const { type, entityId, data, async = true } = body;

    if (!type || !entityId || !data) {
      return NextResponse.json({ error: 'Missing required fields: type, entityId, data' }, { status: 400 });
    }

    if (type !== 'profile' && type !== 'job') {
      return NextResponse.json({ error: 'Invalid type. Must be "profile" or "job"' }, { status: 400 });
    }

    if (async) {
      // Queue the embedding generation job
      const q = getEmbeddingQueue();
      if (q) {
        await q.add('generate-embedding', { type, entityId, data } as EmbeddingJob);
      }

      return NextResponse.json({ 
        success: true, 
        message: 'Embedding generation queued',
        jobId: entityId,
      });
    } else {
      // Generate embedding synchronously
      let embedding: number[];
      
      if (type === 'profile') {
        embedding = await embeddings.generateProfileEmbedding(data);
      } else {
        embedding = await embeddings.generateJobEmbedding(data);
      }

      return NextResponse.json({ 
        success: true, 
        embedding,
        dimensions: embedding.length,
      });
    }
  } catch (error) {
    console.error('Error generating embedding:', error);
    return NextResponse.json({ error: 'Failed to generate embedding' }, { status: 500 });
  }
}
