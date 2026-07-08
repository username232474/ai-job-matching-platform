/**
 * Worker process entrypoint.
 *
 * Run this process separately from Next.js to handle background jobs:
 *   npm run workers
 */
import { config } from 'dotenv';
import path from 'path';

// Load .env.local before anything else (Next.js does this automatically,
// but workers run as a standalone Node process so we load it manually)
config({ path: path.resolve(process.cwd(), '.env.local') });
config({ path: path.resolve(process.cwd(), '.env') });
import { createEmbeddingWorker } from './embedding-worker';
import { createResumeParsingWorker } from './resume-parsing-worker';
import { createRecommendationWorker } from './recommendation-worker';
import { createBehavioralLearningWorker } from './behavioral-learning-worker';
import { createNotificationWorker } from './notification-worker';
import { createFraudDetectionWorker } from './fraud-detection-worker';

async function main() {
  if (!process.env.REDIS_URL) {
    console.warn('[Workers] REDIS_URL is not set — all queue workers will be skipped.');
    console.warn('[Workers] To enable workers, set REDIS_URL in your .env.local file.');
    console.warn('[Workers] Example: REDIS_URL=redis://localhost:6379');
    console.warn('[Workers] Or use a managed Redis: https://upstash.com');
    console.log('[Workers] Exiting — no workers to run without Redis.');
    process.exit(0);
  }

  console.log('[Workers] Starting all background workers...');

  const workers = [
    await createEmbeddingWorker(),
    createResumeParsingWorker(),
    createRecommendationWorker(),
    createBehavioralLearningWorker(),
    createNotificationWorker(),
    createFraudDetectionWorker(),
  ].filter(Boolean);

  console.log(`[Workers] ${workers.length} workers running.`);

  async function shutdown(signal: string) {
    console.log(`[Workers] ${signal} received — shutting down gracefully...`);
    await Promise.allSettled(workers.map(w => w?.close()));
    console.log('[Workers] All workers stopped.');
    process.exit(0);
  }

  process.on('SIGTERM', () => shutdown('SIGTERM'));
  process.on('SIGINT', () => shutdown('SIGINT'));
}

main().catch(err => {
  console.error('[Workers] Fatal startup error:', err);
  process.exit(1);
});
