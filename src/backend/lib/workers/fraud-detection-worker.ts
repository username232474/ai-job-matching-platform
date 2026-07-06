import { Worker } from 'bullmq';
import { sql } from '@backend/lib/db/client';
import { getRedisConnectionConfig } from '@backend/lib/queues/redis';
import { createAuditLog } from '@backend/lib/services/auditLogService';

export function createFraudDetectionWorker() {
  if (!process.env.REDIS_URL) {
    console.warn('[FraudDetection] Redis not configured, worker not started.');
    return null;
  }

  const worker = new Worker(
    'fraud-detection',
    async (job) => {
      const { type } = job.data;
      switch (type) {
        case 'duplicate_resumes':    await detectDuplicateResumes(); break;
        case 'suspicious_employers': await detectSuspiciousEmployers(); break;
        case 'bot_activity':         await detectBotActivity(); break;
        default: console.warn(`[FraudDetection] Unknown type: ${type}`);
      }
    },
    { connection: getRedisConnectionConfig() }
  );

  worker.on('completed', job => console.log(`[FraudDetection] completed: ${job.id}`));
  worker.on('failed', (job, err) => console.error(`[FraudDetection] failed: ${job?.id}`, err));
  return worker;
}

async function detectDuplicateResumes() {
  try {
    const duplicates = await sql`
      SELECT "resumeUrl", COUNT(*) AS count, array_agg("userId") AS user_ids
      FROM job_seeker_profiles
      WHERE "resumeUrl" IS NOT NULL
        AND "updatedAt" > NOW() - INTERVAL '1 hour'
      GROUP BY "resumeUrl"
      HAVING COUNT(*) > 2
    `;
    for (const dup of duplicates) {
      await createAuditLog({
        action: 'FRAUD_DUPLICATE_RESUMES',
        entityType: 'resume',
        newValues: {
          resumeUrl: String(dup['resumeUrl']),
          userIds: dup.user_ids,
          count: dup.count,
        },
      });
    }
  } catch (err) {
    console.warn('detectDuplicateResumes failed:', err);
  }
}

async function detectSuspiciousEmployers() {
  try {
    const suspicious = await sql`
      SELECT "employerId", COUNT(*) AS job_count
      FROM jobs
      WHERE "createdAt" > NOW() - INTERVAL '24 hours'
      GROUP BY "employerId"
      HAVING COUNT(*) > 50
    `;
    for (const susp of suspicious) {
      await createAuditLog({
        action: 'FRAUD_SUSPICIOUS_EMPLOYER',
        entityType: 'employer',
        entityId: String(susp['employerId']),
        newValues: { jobCount: susp.job_count, timeframe: '24h' },
      });
    }
  } catch (err) {
    console.warn('detectSuspiciousEmployers failed:', err);
  }
}

async function detectBotActivity() {
  try {
    const bots = await sql`
      SELECT re."userId", u.email, COUNT(*) AS event_count
      FROM recommendation_events re
      JOIN users u ON u.id = re."userId"
      WHERE re."createdAt" > NOW() - INTERVAL '1 hour'
      GROUP BY re."userId", u.email
      HAVING COUNT(*) > 500
    `;
    for (const bot of bots) {
      await createAuditLog({
        userId: String(bot['userId']),
        action: 'FRAUD_BOT_DETECTED',
        entityType: 'user',
        entityId: String(bot['userId']),
        newValues: { email: bot.email, eventCount: bot.event_count },
      });
    }
  } catch (err) {
    console.warn('detectBotActivity failed:', err);
  }
}
