import { Worker, Job } from 'bullmq';
import { neon } from '@neondatabase/serverless';
import { embeddings } from '../ai/embeddings';
import { QUEUE_NAMES, type EmbeddingJob } from '../queues';

const sql = neon(process.env.DATABASE_URL!);

export async function createEmbeddingWorker() {
  const connection = {
    host: process.env.REDIS_HOST || 'localhost',
    port: parseInt(process.env.REDIS_PORT || '6379'),
  };

  const worker = new Worker<EmbeddingJob>(
    QUEUE_NAMES.EMBEDDING_GENERATION,
    async (job: Job<EmbeddingJob>) => {
      const { type, entityId, data } = job.data;
      try {
        let embedding: number[];

        if (type === 'profile') {
          embedding = await embeddings.generateProfileEmbedding(data as Parameters<typeof embeddings.generateProfileEmbedding>[0]);
          const embeddingStr = JSON.stringify(embedding);
          await sql`
            UPDATE job_seeker_profiles
            SET profile_embedding = ${embeddingStr}, updated_at = NOW()
            WHERE user_id = ${entityId}
          `;
        } else if (type === 'job') {
          embedding = await embeddings.generateJobEmbedding(data as Parameters<typeof embeddings.generateJobEmbedding>[0]);
          const embeddingStr = JSON.stringify(embedding);
          await sql`
            UPDATE jobs
            SET job_embedding = ${embeddingStr}, updated_at = NOW()
            WHERE id = ${entityId}
          `;
        } else {
          throw new Error(`Unknown embedding type: ${type}`);
        }

        return { success: true, entityId, type };
      } catch (error) {
        console.error(`Embedding error for ${type} ${entityId}:`, error);
        throw error;
      }
    },
    { connection, concurrency: 3 }
  );

  worker.on('completed', (job) => console.log(`Embedding job completed: ${job.id}`));
  worker.on('failed', (job, err) => console.error(`Embedding job failed: ${job?.id}`, err));

  return worker;
}
