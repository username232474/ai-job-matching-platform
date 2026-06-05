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
        case 'duplicate_resumes': await detectDuplicateResumes(); break;
        case 'suspicious_employers': await detectSuspiciousEmployers(); break;
        case 'bot_activity': await detectBotActivity(); break;
        default: console.warn(`[FraudDetection] Unknown type: ${type}`);
      }
    },
    { connection: getRedisConnectionConfig() }
  );

  worker.on('completed', (job) => console.log(`[FraudDetection] completed: ${job.id}`));
  worker.on('failed', (job, err) => console.error(`[FraudDetection] failed: ${job?.id}`, err));
  return worker;
}

async function detectDuplicateResumes() {
  try {
    const duplicates = await sql`
      SELECT resume_url, COUNT(*) as count, array_agg(user_id) as user_ids
      FROM job_seeker_profiles
      WHERE resume_url IS NOT NULL
        AND updated_at > NOW() - INTERVAL '1 hour'
      GROUP BY resume_url
      HAVING COUNT(*) > 2
    `;
    for (const dup of duplicates) {
      await createAuditLog({
        action: 'FRAUD_DUPLICATE_RESUMES',
        entityType: 'resume',
        newValues: { resumeUrl: dup.resume_url, userIds: dup.user_ids, count: dup.count },
      });
    }
  } catch (err) {
    console.warn('detectDuplicateResumes failed:', err);
  }
}

async function detectSuspiciousEmployers() {
  try {
    const suspicious = await sql`
      SELECT employer_id, COUNT(*) as job_count
      FROM jobs
      WHERE created_at > NOW() - INTERVAL '24 hours'
      GROUP BY employer_id
      HAVING COUNT(*) > 50
    `;
    for (const susp of suspicious) {
      await createAuditLog({
        action: 'FRAUD_SUSPICIOUS_EMPLOYER',
        entityType: 'employer',
        entityId: String(susp.employer_id),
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
      SELECT re.user_id, u.email, COUNT(*) as event_count
      FROM recommendation_events re
      JOIN users u ON u.id = re.user_id
      WHERE re.created_at > NOW() - INTERVAL '1 hour'
      GROUP BY re.user_id, u.email
      HAVING COUNT(*) > 500
    `;
    for (const bot of bots) {
      await createAuditLog({
        userId: String(bot.user_id),
        action: 'FRAUD_BOT_DETECTED',
        entityType: 'user',
        entityId: String(bot.user_id),
        newValues: { email: bot.email, eventCount: bot.event_count },
      });
    }
  } catch (err) {
    console.warn('detectBotActivity failed:', err);
  }
}
