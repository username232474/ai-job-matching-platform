import { Worker, Job } from 'bullmq';
import { sql } from '@backend/lib/db/client';
import { getRedisConnectionConfig } from '@backend/lib/queues/redis';
import { QUEUE_NAMES, type NotificationJob } from '@backend/lib/queues';
import { workerMonitor } from '@backend/lib/monitoring/worker-health';

/**
 * Processes notification jobs — writes records to the notifications table
 * and optionally dispatches emails for high-priority alert types.
 */
export function createNotificationWorker() {
  if (!process.env.REDIS_URL) {
    console.warn('[NotificationWorker] Redis not configured, worker not started.');
    return null;
  }

  const workerId = `notification-worker-${process.pid}`;
  workerMonitor.registerWorker(workerId, 'notifications');

  const worker = new Worker<NotificationJob>(
    QUEUE_NAMES.NOTIFICATIONS,
    async (job: Job<NotificationJob>) => {
      const { userId, type, title, message } = job.data;

      try {
        const { newId } = await import('@backend/lib/db/ids');

        await sql`
          INSERT INTO notifications (id, "userId", type, title, message, "isRead", "createdAt")
          VALUES (${newId('notif')}, ${userId}, ${type}, ${title}, ${message}, false, NOW())
        `;

        // Email dispatch for high-priority notification types
        const emailTypes = ['application_status', 'interview_scheduled', 'new_match'];
        if (emailTypes.includes(type) && process.env.SMTP_FROM) {
          // Email sending is best-effort — failure doesn't fail the job
          try {
            const { sendApplicationStatusEmail } = await import('@backend/lib/email/send');
            const userRows = await sql`SELECT email, name FROM users WHERE id = ${userId} LIMIT 1`;
            if (userRows.length > 0 && type === 'application_status') {
              await sendApplicationStatusEmail(
                String(userRows[0].email),
                String(userRows[0].name),
                title,
                message,
              );
            }
          } catch (emailError) {
            console.warn('[NotificationWorker] Email dispatch failed (non-fatal):', emailError);
          }
        }

        console.log(`[NotificationWorker] Notification ${type} delivered to user ${userId}`);
        return { success: true };
      } catch (error) {
        console.error('[NotificationWorker] Failed:', error);
        throw error;
      }
    },
    { connection: getRedisConnectionConfig(), concurrency: 10 }
  );

  worker.on('completed', (job) => {
    console.log(`[NotificationWorker] ✓ ${job.id}`);
    const processingTime = job.finishedOn && job.processedOn
      ? job.finishedOn - job.processedOn
      : 0;
    workerMonitor.recordJobProcessed(workerId, processingTime, true);
  });

  worker.on('failed', (job, err) => {
    console.error(`[NotificationWorker] ✗ ${job?.id}`, err);
    workerMonitor.recordJobProcessed(workerId, 0, false);
    workerMonitor.updateWorkerStatus(workerId, 'failed');
  });

  worker.on('error', (err) => {
    console.error(`[NotificationWorker] Worker error:`, err);
    workerMonitor.updateWorkerStatus(workerId, 'failed');
  });

  worker.on('closing', () => {
    workerMonitor.updateWorkerStatus(workerId, 'stopped');
  });

  return worker;
}
