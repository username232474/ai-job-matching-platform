'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  Typography,
  Paper,
  List,
  ListItem,
  ListItemText,
  Button,
  Box,
  Alert,
  CircularProgress,
  Divider,
} from '@mui/material';
import { useAuth } from '@/contexts/AuthContext';
import { AppShell } from '@/components/layout/AppShell';
import {
  fetchNotifications,
  markNotificationsAsRead,
  clearAllNotifications,
  type NotificationItem,
} from '@frontend/lib/api/notifications';

export default function NotificationsPage() {
  const { user, loading: authLoading } = useAuth();
  const router = useRouter();
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    setLoading(true);
    try {
      const list = await fetchNotifications();
      setNotifications(list);
    } catch {
      // fail silently — empty state is shown
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!authLoading && !user) router.push('/login');
  }, [user, authLoading, router]);

  useEffect(() => {
    if (user) load();
  }, [user]);

  if (authLoading || !user) return null;

  const handleOpen = async (notif: NotificationItem) => {
    if (!notif.isRead) {
      await markNotificationsAsRead([notif.id]);
      await load();
    }
    if (notif.type === 'application_status') {
      router.push('/applications');
    } else if (notif.type === 'new_candidate') {
      router.push('/employer/jobs');
    }
  };

  return (
    <AppShell maxWidth="md">
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
        <Typography variant="h4">Notifications</Typography>
        <Box sx={{ display: 'flex', gap: 1 }}>
          <Button size="small" onClick={() => markNotificationsAsRead().then(load)}>
            Mark all read
          </Button>
          <Button size="small" color="error" onClick={() => clearAllNotifications().then(load)}>
            Clear all
          </Button>
        </Box>
      </Box>

      {loading ? (
        <Box sx={{ textAlign: 'center', py: 8 }}>
          <CircularProgress />
        </Box>
      ) : notifications.length === 0 ? (
        <Alert severity="info">No notifications yet.</Alert>
      ) : (
        <Paper>
          <List disablePadding>
            {notifications.map((notif, i) => (
              <Box key={notif.id}>
                {i > 0 && <Divider />}
                <ListItem
                  sx={{
                    bgcolor: notif.isRead ? 'transparent' : 'action.hover',
                    cursor: 'pointer',
                    py: 2,
                  }}
                  onClick={() => handleOpen(notif)}
                >
                  <ListItemText
                    primary={notif.title}
                    secondary={
                      <>
                        <Typography component="span" variant="body2" sx={{ display: 'block', my: 0.5 }}>
                          {notif.message}
                        </Typography>
                        <Typography component="span" variant="caption" color="text.secondary">
                          {new Date(notif.createdAt).toLocaleString()}
                        </Typography>
                      </>
                    }
                    slotProps={{
                      primary: {
                        sx: { fontWeight: notif.isRead ? 500 : 700 },
                      },
                    }}
                  />
                </ListItem>
              </Box>
            ))}
          </List>
        </Paper>
      )}
    </AppShell>
  );
}
