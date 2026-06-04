export interface NotificationItem {
  id: string;
  userId: string;
  type: string;
  title: string;
  message: string;
  isRead: boolean;
  createdAt: string;
}

export async function fetchNotifications(): Promise<NotificationItem[]> {
  try {
    const res = await fetch('/api/notifications', { credentials: 'include' });
    if (res.ok) {
      const data = await res.json();
      return data.notifications ?? [];
    }
  } catch (error) {
    console.error('Error fetching notifications:', error);
  }
  return [];
}

export async function markNotificationsAsRead(ids?: string[]): Promise<boolean> {
  try {
    const res = await fetch('/api/notifications', {
      method: 'PUT',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ids }),
    });
    return res.ok;
  } catch (error) {
    console.error('Error marking notifications as read:', error);
    return false;
  }
}

export async function clearAllNotifications(): Promise<boolean> {
  try {
    const res = await fetch('/api/notifications', {
      method: 'DELETE',
      credentials: 'include',
    });
    return res.ok;
  } catch (error) {
    console.error('Error clearing notifications:', error);
    return false;
  }
}
