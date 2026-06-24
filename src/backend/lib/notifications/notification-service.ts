import { neon } from '@neondatabase/serverless';
import { newId } from '@backend/lib/db/ids';

const sql = neon(process.env.DATABASE_URL!);

interface NotificationData {
  userId: string;
  type: string;
  title: string;
  message: string;
}

export class NotificationService {
  async create(data: NotificationData) {
    try {
      const id = newId('notif');
      const result = await sql`
        INSERT INTO notifications (id, "userId", type, title, message, "isRead", "createdAt")
        VALUES (${id}, ${data.userId}, ${data.type}, ${data.title}, ${data.message}, false, NOW())
        RETURNING id
      `;
      return result[0];
    } catch (error) {
      console.error('Error creating notification:', error);
      return null;
    }
  }

  async getForUser(userId: string, limit = 20) {
    try {
      return await sql`
        SELECT * FROM notifications
        WHERE "userId" = ${userId}
        ORDER BY "createdAt" DESC
        LIMIT ${limit}
      `;
    } catch (error) {
      console.error('Error getting notifications:', error);
      return [];
    }
  }

  async markAllAsRead(userId: string) {
    try {
      await sql`UPDATE notifications SET "isRead" = true WHERE "userId" = ${userId}`;
    } catch (error) {
      console.error('Error marking all notifications as read:', error);
    }
  }

  async getUnreadCount(userId: string): Promise<number> {
    try {
      const result = await sql`
        SELECT COUNT(*)::int AS count FROM notifications
        WHERE "userId" = ${userId} AND "isRead" = false
      `;
      return Number(result[0]?.count ?? 0);
    } catch { return 0; }
  }

  async markAsRead(notificationId: string) {
    try {
      await sql`UPDATE notifications SET "isRead" = true WHERE id = ${notificationId}`;
    } catch (error) {
      console.error('Error marking notification as read:', error);
    }
  }

  async deleteAll(userId: string) {
    try {
      await sql`DELETE FROM notifications WHERE "userId" = ${userId}`;
    } catch (error) {
      console.error('Error deleting notifications:', error);
    }
  }
}

export const notificationService = new NotificationService();
