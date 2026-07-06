/**
 * Worker process entrypoint.
 *
 * Run this process separately from Next.js to handle background jobs:
 *   node --loader ts-node/esm src/backend/lib/workers/start-workers.ts
 *   OR add a "workers" script to package.json:
 *   "workers": "tsx src/backend/lib/workers/start-workers.ts"
 *
 * All workers gracefully shut down on SIGTERM / SIGINT.
 */
import { createEmbeddingWorker } from './embedding-worker';
import { createResumeParsingWorker } from './resume-parsing-worker';
import { createRecommendationWorker } from './recommendation-worker';
import { createBehavioralLearningWorker } from './behavioral-learning-worker';
import { createNotificationWorker } from './notification-worker';
import { createFraudDetectionWorker } from './fraud-detection-worker';

async function main() {
  if (!process.env.REDIS_URL) {
    console.error('[Workers] REDIS_URL is not set. Exiting.');
    process.exit(1);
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
