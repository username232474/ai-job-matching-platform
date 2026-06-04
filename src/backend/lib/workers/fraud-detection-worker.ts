import { Worker } from 'bullmq';
import { neon } from '@neondatabase/serverless';
import { getRedisConnectionConfig } from '@/lib/queues/redis';
import { createAuditLog } from '@/lib/services/auditLogService';

const sql = neon(process.env.DATABASE_URL!);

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
        case 'duplicate_resumes':
          await detectDuplicateResumes();
          break;
        case 'suspicious_employers':
          await detectSuspiciousEmployers();
          break;
        case 'bot_activity':
          await detectBotActivity();
          break;
        default:
          console.warn(`[FraudDetection] Unknown type: ${type}`);
      }
    },
    { connection: getRedisConnectionConfig() }
  );

  worker.on('completed', (job) => console.log(`[FraudDetection] Job completed: ${job.id}`));
  worker.on('failed', (job, err) => console.error(`[FraudDetection] Job failed: ${job?.id}`, err));

  return worker;
}

async function detectDuplicateResumes() {
  // Find job seeker profiles with same resumeUrl uploaded within 1 hour (as a proxy for duplicate detection)
  const duplicates = await sql`
    SELECT "resumeUrl", COUNT(*) as count, array_agg("userId") as user_ids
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
      newValues: { resumeUrl: dup.resumeUrl, userIds: dup.user_ids, count: dup.count },
    });
  }
}

async function detectSuspiciousEmployers() {
  // Employers who posted > 50 jobs in last 24 hours
  const suspicious = await sql`
    SELECT "employerId", COUNT(*) as job_count
    FROM jobs
    WHERE "createdAt" > NOW() - INTERVAL '24 hours'
    GROUP BY "employerId"
    HAVING COUNT(*) > 50
  `;

  for (const susp of suspicious) {
    await createAuditLog({
      action: 'FRAUD_SUSPICIOUS_EMPLOYER',
      entityType: 'employer',
      entityId: String(susp.employerId),
      newValues: { jobCount: susp.job_count, timeframe: '24h' },
    });
  }
}

async function detectBotActivity() {
  // Users with >500 recommendation events in 1 hour — impossible for a human
  const bots = await sql`
    SELECT re."userId", u.email, COUNT(*) as event_count
    FROM recommendation_events re
    JOIN users u ON u.id = re."userId"
    WHERE re."createdAt" > NOW() - INTERVAL '1 hour'
    GROUP BY re."userId", u.email
    HAVING COUNT(*) > 500
  `;

  for (const bot of bots) {
    await createAuditLog({
      userId: String(bot.userId),
      action: 'FRAUD_BOT_DETECTED',
      entityType: 'user',
      entityId: String(bot.userId),
      newValues: { email: bot.email, eventCount: bot.event_count },
    });
  }
}
