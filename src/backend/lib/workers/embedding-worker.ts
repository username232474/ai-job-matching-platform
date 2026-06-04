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
        console.log(`Processing embedding job for ${type}: ${entityId}`);

        let embedding: number[];
        let updateQuery: string;
        let updateParams: any[];

        if (type === 'profile') {
          // Generate profile embedding
          embedding = await embeddings.generateProfileEmbedding(data);
          updateQuery = `
            UPDATE job_seeker_profiles
            SET "profileEmbedding" = $1, "updatedAt" = NOW()
            WHERE id = $2
          `;
          updateParams = [embedding, entityId];
        } else if (type === 'job') {
          // Generate job embedding
          embedding = await embeddings.generateJobEmbedding(data);
          updateQuery = `
            UPDATE jobs
            SET "jobEmbedding" = $1, "updatedAt" = NOW()
            WHERE id = $2
          `;
          updateParams = [embedding, entityId];
        } else {
          throw new Error(`Unknown embedding type: ${type}`);
        }

        // Convert embedding to pgvector format
        const embeddingArray = `[${embedding.join(',')}]`;
        await sql.query(updateQuery, [embeddingArray, entityId]);

        console.log(`Successfully generated embedding for ${type}: ${entityId}`);
        return { success: true, entityId, type };
      } catch (error) {
        console.error(`Error generating embedding for ${type} ${entityId}:`, error);
        throw error;
      }
    },
    {
      connection,
      concurrency: 3,
    }
  );

  worker.on('completed', (job) => {
    console.log(`Embedding job completed: ${job.id}`);
  });

  worker.on('failed', (job, err) => {
    console.error(`Embedding job failed: ${job?.id}`, err);
  });

  return worker;
}
