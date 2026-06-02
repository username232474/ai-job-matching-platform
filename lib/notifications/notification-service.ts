import { neon } from '@neondatabase/serverless';
import { getNotificationQueue, type NotificationJob } from '../queues';

const sql = neon(process.env.DATABASE_URL!);

export class NotificationService {
  async createNotification(data: {
    userId: string;
    type: string;
    title: string;
    message: string;
    data?: any;
  }) {
    try {
      const result = await sql`
        INSERT INTO notifications ("userId", type, title, message, "createdAt")
        VALUES (${data.userId}, ${data.type}, ${data.title}, ${data.message}, NOW())
        RETURNING id
      `;

      // Add to queue for processing (if Redis is configured)
      const q = getNotificationQueue();
      if (q) {
        await q.add('send-notification', {
          userId: data.userId,
          type: data.type,
          title: data.title,
          message: data.message,
          data: data.data,
        } as NotificationJob);
      }

      return result[0];
    } catch (error) {
      console.error('Error creating notification:', error);
      throw error;
    }
  }

  async getUserNotifications(userId: string, limit: number = 20) {
    try {
      const notifications = await sql`
        SELECT *
        FROM notifications
        WHERE "userId" = ${userId}
        ORDER BY "createdAt" DESC
        LIMIT ${limit}
      `;
      return notifications;
    } catch (error) {
      console.error('Error getting notifications:', error);
      return [];
    }
  }

  async markAsRead(notificationId: string) {
    try {
      await sql`
        UPDATE notifications
        SET "isRead" = true
        WHERE id = ${notificationId}
      `;
    } catch (error) {
      console.error('Error marking notification as read:', error);
    }
  }

  async markAllAsRead(userId: string) {
    try {
      await sql`
        UPDATE notifications
        SET "isRead" = true
        WHERE "userId" = ${userId}
      `;
    } catch (error) {
      console.error('Error marking all notifications as read:', error);
    }
  }

  async getUnreadCount(userId: string): Promise<number> {
    try {
      const result = await sql`
        SELECT COUNT(*) as count
        FROM notifications
        WHERE "userId" = ${userId} AND "isRead" = false
      `;
      return result[0].count;
    } catch (error) {
      console.error('Error getting unread count:', error);
      return 0;
    }
  }

  // Notification type helpers
  async notifyNewJobMatch(userId: string, jobTitle: string, companyName: string) {
    return this.createNotification({
      userId,
      type: 'job_match',
      title: 'New Job Match Found',
      message: `We found a new job match for you: ${jobTitle} at ${companyName}`,
      data: { jobTitle, companyName },
    });
  }

  async notifyApplicationStatus(userId: string, jobTitle: string, status: string) {
    return this.createNotification({
      userId,
      type: 'application_status',
      title: 'Application Status Update',
      message: `Your application for ${jobTitle} is now ${status}`,
      data: { jobTitle, status },
    });
  }

  async notifyNewJobPosted(userId: string, jobTitle: string, companyName: string) {
    return this.createNotification({
      userId,
      type: 'new_job',
      title: 'New Job Posted',
      message: `${companyName} just posted: ${jobTitle}`,
      data: { jobTitle, companyName },
    });
  }

  async notifySkillGap(userId: string, missingSkills: string[]) {
    return this.createNotification({
      userId,
      type: 'skill_gap',
      title: 'Skill Gap Analysis',
      message: `You may want to learn: ${missingSkills.slice(0, 3).join(', ')}`,
      data: { missingSkills },
    });
  }
}

export const notifications = new NotificationService();
