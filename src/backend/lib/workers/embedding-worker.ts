import { Worker, Job } from 'bullmq';
import { sql } from '@backend/lib/db/client';
import { embeddings } from '../ai/embeddings';
import { embeddingToJson } from '../matching/embeddings';
import { QUEUE_NAMES, type EmbeddingJob } from '../queues';
import { workerMonitor } from '@backend/lib/monitoring/worker-health';
import { newId } from '@backend/lib/db/ids';



export async function createEmbeddingWorker() {
  if (!process.env.REDIS_URL && !process.env.REDIS_HOST) {
    console.log('[EmbeddingWorker] Redis not configured, worker not started.');
    return null;
  }

  const redisUrl = process.env.REDIS_URL;
  const connection = redisUrl
    ? { url: redisUrl }
    : {
        host: process.env.REDIS_HOST || 'localhost',
        port: parseInt(process.env.REDIS_PORT || '6379'),
      };

  const workerId = `embedding-worker-${process.pid}`;
  workerMonitor.registerWorker(workerId, 'embeddings');

  const worker = new Worker<EmbeddingJob>(
    QUEUE_NAMES.EMBEDDING_GENERATION,
    async (job: Job<EmbeddingJob>) => {
      const { type, entityId, data } = job.data;
      try {
        let embedding: number[];

        if (type === 'profile') {
          embedding = await embeddings.generateProfileEmbedding(
            data as Parameters<typeof embeddings.generateProfileEmbedding>[0]
          );
          // camelCase columns: "profileEmbedding", "userId", "updatedAt"
          await sql`
            UPDATE job_seeker_profiles
            SET "profileEmbedding" = ${embeddingToJson(embedding)}::vector, "updatedAt" = NOW()
            WHERE "userId" = ${entityId}
          `;
        } else if (type === 'job') {
          embedding = await embeddings.generateJobEmbedding(
            data as Parameters<typeof embeddings.generateJobEmbedding>[0]
          );
          // camelCase columns: "jobEmbedding", "updatedAt"
          await sql`
            UPDATE jobs
            SET "jobEmbedding" = ${embeddingToJson(embedding)}::vector, "updatedAt" = NOW()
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

  worker.on('completed', (job) => {
    console.log(`✓ Embedding job completed: ${job.id}`);
    const processingTime = job.finishedOn && job.processedOn
      ? job.finishedOn - job.processedOn
      : 0;
    workerMonitor.recordJobProcessed(workerId, processingTime, true);
  });

  worker.on('failed', async (job, err) => {
    console.error(`✗ Embedding job failed: ${job?.id}`, err);
    workerMonitor.recordJobProcessed(workerId, 0, false);
    workerMonitor.updateWorkerStatus(workerId, 'failed');

    // Log failure to failed_embeddings table for admin visibility and retry
    if (job?.data) {
      const { type, entityId } = job.data;
      const errorMessage = err instanceof Error ? err.message : String(err);
      try {
        await sql`
          INSERT INTO failed_embeddings (id, entity_type, entity_id, error_message, retry_count, created_at)
          VALUES (${newId('fe')}, ${type}, ${entityId}, ${errorMessage}, 1, NOW())
          ON CONFLICT (entity_type, entity_id)
          DO UPDATE SET
            retry_count = failed_embeddings.retry_count + 1,
            error_message = EXCLUDED.error_message,
            last_retry_at = NOW()
        `;
      } catch (dbError) {
        console.error(`[EmbeddingWorker] Failed to log embedding failure to DB:`, dbError);
      }
    }
  });

  worker.on('error', (err) => {
    console.error(`[EmbeddingWorker] Worker error:`, err);
    workerMonitor.updateWorkerStatus(workerId, 'failed');
  });

  worker.on('closing', () => {
    workerMonitor.updateWorkerStatus(workerId, 'stopped');
  });

  return worker;
}
