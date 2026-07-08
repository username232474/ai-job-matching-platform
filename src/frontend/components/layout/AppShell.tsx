'use client';

import { useAuth } from '@/contexts/AuthContext';
import { useRouter, usePathname } from 'next/navigation';
import { useState, useEffect, useCallback } from 'react';
import {
  AppBar,
  Toolbar,
  Typography,
  Button,
  Box,
  Container,
  Badge,
  IconButton,
  Popover,
  List,
  ListItem,
  ListItemText,
  Divider,
  Drawer,
  useMediaQuery,
  useTheme,
} from '@mui/material';
import NotificationsIcon from '@mui/icons-material/Notifications';
import AutoAwesomeIcon from '@mui/icons-material/AutoAwesome';
import MenuIcon from '@mui/icons-material/Menu';
import CloseIcon from '@mui/icons-material/Close';
import { fetchNotifications, markNotificationsAsRead, clearAllNotifications, NotificationItem } from '@frontend/lib/api/notifications';
import { BRAND, brandGradient } from '@frontend/lib/theme/brand';
import { AICopilot } from '@/components/chat/AICopilot';
import { ThemeToggle } from '@/components/layout/ThemeToggle';

export function AppShell({
  children,
  maxWidth = 'lg',
  noPadding = false,
}: {
  children: React.ReactNode;
  maxWidth?: 'sm' | 'md' | 'lg' | 'xl' | false;
  /** Use for full-bleed dashboard heroes */
  noPadding?: boolean;
}) {
  const { user, loading, logout } = useAuth();
  const router = useRouter();
  const pathname = usePathname();
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('md'));
  const [mobileOpen, setMobileOpen] = useState(false);

  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [notifAnchorEl, setNotifAnchorEl] = useState<HTMLButtonElement | null>(null);

  const loadNotifications = useCallback(async () => {
    if (!user) return;
    const list = await fetchNotifications();
    setNotifications(list);
  }, [user]);

  useEffect(() => {
    if (!user) return;
    const controller = new AbortController();

    const load = async () => {
      if (controller.signal.aborted) return;
      const list = await fetchNotifications(controller.signal);
      if (!controller.signal.aborted) setNotifications(list);
    };

    load();
    const interval = setInterval(load, 30000);
    return () => {
      controller.abort();
      clearInterval(interval);
    };
  }, [user]);

  const handleNotifClick = (event: React.MouseEvent<HTMLButtonElement>) => {
    setNotifAnchorEl(event.currentTarget);
  };

  const handleNotifClose = () => {
    setNotifAnchorEl(null);
  };

  const handleMarkAllRead = async () => {
    await markNotificationsAsRead();
    const list = await fetchNotifications();
    setNotifications(list);
  };

  const handleClearAll = async () => {
    await clearAllNotifications();
    setNotifications([]);
    handleNotifClose();
  };

  const handleNotificationItemClick = async (notif: NotificationItem) => {
    if (!notif.isRead) {
      await markNotificationsAsRead([notif.id]);
      const list = await fetchNotifications();
      setNotifications(list);
    }
    handleNotifClose();
    if (notif.type === 'application_status') router.push('/applications');
    else if (notif.type === 'new_candidate') router.push('/employer/jobs');
  };

  if (loading) {
    return (
      <Container>
        <Typography sx={{ mt: 4, textAlign: 'center' }}>Loading...</Typography>
      </Container>
    );
  }

  if (!user) {
    return null;
  }

  const unreadCount = notifications.filter((n) => !n.isRead).length;
  const popoverOpen = Boolean(notifAnchorEl);

  const nav = (path: string, label: string, onClick?: () => void) => (
    <Button
      color="inherit"
      onClick={() => { router.push(path); onClick?.(); }}
      sx={{
        mr: 1,
        fontWeight: pathname.startsWith(path) ? 700 : 400,
        textDecoration: pathname.startsWith(path) ? 'underline' : 'none',
        justifyContent: 'flex-start',
      }}
    >
      {label}
    </Button>
  );

  const navLinks = (onClose?: () => void) => (
    <>
      {user?.role === 'job_seeker' && nav('/dashboard', 'Dashboard', onClose)}
      {user?.role === 'job_seeker' && nav('/jobs', 'Jobs', onClose)}
      {user?.role === 'job_seeker' && nav('/saved-jobs', 'Saved', onClose)}
      {user?.role === 'job_seeker' && nav('/applications', 'Applications', onClose)}
      {user?.role === 'job_seeker' && nav('/profile', 'Profile', onClose)}
      {user?.role === 'employer' && nav('/employer/dashboard', 'Dashboard', onClose)}
      {user?.role === 'employer' && nav('/employer/jobs', 'Manage jobs', onClose)}
      {user?.role === 'employer' && nav('/jobs/create', 'Post job', onClose)}
      {user?.role === 'employer' && nav('/profile', 'Profile', onClose)}
      {user?.role === 'admin' && nav('/admin', 'Admin', onClose)}
      {user?.role === 'admin' && nav('/admin/users', 'Users', onClose)}
      {user?.role === 'admin' && nav('/admin/jobs', 'Jobs', onClose)}
      {user?.role === 'admin' && nav('/jobs/create', 'Post job', onClose)}
      {user?.role === 'admin' && nav('/admin/ai', 'AI Engine', onClose)}
      {user?.role === 'admin' && nav('/admin/audit', 'Audit', onClose)}
      {user?.role === 'admin' && nav('/admin/settings', 'Settings', onClose)}
    </>
  );

  return (
    <>
      <AppBar position="sticky" elevation={0} sx={{ background: brandGradient }}>
        <Toolbar>
          <Box
            sx={{ flexGrow: 1, display: 'flex', alignItems: 'center', gap: 1, cursor: 'pointer' }}
            onClick={() => {
              if (user.role === 'admin') router.push('/admin');
              else if (user.role === 'employer') router.push('/employer/dashboard');
              else router.push('/dashboard');
            }}
          >
            <AutoAwesomeIcon sx={{ fontSize: 28 }} />
            <Box>
              <Typography variant="h6" sx={{ fontWeight: 800, lineHeight: 1.1 }}>
                {BRAND.name}
              </Typography>
              <Typography variant="caption" sx={{ opacity: 0.85, display: { xs: 'none', sm: 'block' } }}>
                {BRAND.tagline}
              </Typography>
            </Box>
          </Box>
          {/* Desktop nav */}
          <Box sx={{ display: { xs: 'none', md: 'flex' }, alignItems: 'center' }}>
            {navLinks()}
            <ThemeToggle />
            <IconButton color="inherit" onClick={handleNotifClick} sx={{ mr: 1 }} aria-label="Notifications">
              <Badge badgeContent={unreadCount} color="error"><NotificationsIcon /></Badge>
            </IconButton>
            <Typography variant="body2" sx={{ mr: 2, opacity: 0.9 }}>{user.name}</Typography>
            <Button color="inherit" onClick={logout}>Logout</Button>
          </Box>

          {/* Mobile: notifications + hamburger */}
          <Box sx={{ display: { xs: 'flex', md: 'none' }, alignItems: 'center', gap: 0.5 }}>
            <IconButton color="inherit" onClick={handleNotifClick} aria-label="Notifications">
              <Badge badgeContent={unreadCount} color="error"><NotificationsIcon /></Badge>
            </IconButton>
            <IconButton color="inherit" onClick={() => setMobileOpen(true)} aria-label="Open menu">
              <MenuIcon />
            </IconButton>
          </Box>
        </Toolbar>
      </AppBar>

      {/* Mobile drawer */}
      <Drawer
        anchor="right"
        open={mobileOpen}
        onClose={() => setMobileOpen(false)}
        slotProps={{ paper: { sx: { width: 260, background: brandGradient } } }}
      >
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', p: 2 }}>
          <Typography variant="h6" sx={{ fontWeight: 800, color: '#fff' }}>{BRAND.name}</Typography>
          <IconButton sx={{ color: '#fff' }} onClick={() => setMobileOpen(false)}>
            <CloseIcon />
          </IconButton>
        </Box>
        <Divider sx={{ borderColor: 'rgba(255,255,255,0.2)' }} />
        <Box sx={{ display: 'flex', flexDirection: 'column', p: 1 }}>
          {navLinks(() => setMobileOpen(false))}
          <Divider sx={{ borderColor: 'rgba(255,255,255,0.2)', my: 1 }} />
          <Typography variant="body2" sx={{ px: 1, py: 0.5, color: 'rgba(255,255,255,0.8)' }}>{user.name}</Typography>
          <Button color="inherit" onClick={() => { logout(); setMobileOpen(false); }} sx={{ justifyContent: 'flex-start' }}>
            Logout
          </Button>
        </Box>
      </Drawer>

      <Box
        component="main"
        sx={{
          bgcolor: 'background.default',
          minHeight: 'calc(100vh - 64px)',
        }}
      >
        {noPadding ? (
          children
        ) : (
          <Container maxWidth={maxWidth === false ? false : maxWidth} sx={{ py: { xs: 2, sm: 4 }, px: { xs: 2, sm: 3 } }}>
            {children}
          </Container>
        )}
      </Box>

      {/* AI Copilot */}
      <AICopilot />

      {/* Notifications Popover */}
      <Popover
        open={popoverOpen}
        anchorEl={notifAnchorEl}
        onClose={handleNotifClose}
        anchorOrigin={{
          vertical: 'bottom',
          horizontal: 'right',
        }}
        transformOrigin={{
          vertical: 'top',
          horizontal: 'right',
        }}
        slotProps={{
          paper: {
            sx: { width: 320, maxHeight: 400 },
          }
        }}
      >
        <Box sx={{ p: 2, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <Typography variant="subtitle1" sx={{ fontWeight: 600 }}>
            Notifications
          </Typography>
          {unreadCount > 0 && (
            <Button size="small" onClick={handleMarkAllRead}>
              Mark all read
            </Button>
          )}
        </Box>
        <Divider />
        <List sx={{ p: 0, maxHeight: 300, overflow: 'auto' }}>
          {notifications.length === 0 ? (
            <ListItem sx={{ py: 3 }}>
              <ListItemText
                primary="No notifications yet"
                slotProps={{
                  primary: { align: 'center', color: 'text.secondary', variant: 'body2' },
                }}
              />
            </ListItem>
          ) : (
            notifications.map((notif) => (
              <ListItem
                key={notif.id}
                component="button"
                sx={{
                  width: '100%',
                  textAlign: 'left',
                  bgcolor: notif.isRead ? 'transparent' : 'action.hover',
                  cursor: 'pointer',
                  borderBottom: 1,
                  borderColor: 'divider',
                  py: 1.5,
                  border: 'none',
                  '&:hover': { bgcolor: 'action.selected' },
                }}
                onClick={() => handleNotificationItemClick(notif)}
              >
                <ListItemText
                  primary={notif.title}
                  secondary={
                    <>
                      <Typography variant="body2" color="text.primary" sx={{ my: 0.5, fontSize: '0.825rem' }}>
                        {notif.message}
                      </Typography>
                      <Typography variant="caption" color="text.secondary">
                        {new Date(notif.createdAt).toLocaleTimeString()}
                      </Typography>
                    </>
                  }
                  slotProps={{
                    primary: {
                      variant: 'subtitle2',
                      sx: { fontWeight: notif.isRead ? 500 : 700 },
                    },
                  }}
                />
              </ListItem>
            ))
          )}
        </List>
        {notifications.length > 0 && (
          <>
            <Divider />
            <Box sx={{ p: 1, display: 'flex', gap: 1 }}>
              <Button
                size="small"
                fullWidth
                onClick={() => { handleNotifClose(); router.push('/notifications'); }}
              >
                View all
              </Button>
              <Button size="small" color="error" fullWidth onClick={handleClearAll}>
                Clear all
              </Button>
            </Box>
          </>
        )}
      </Popover>
    </>
  );
}
