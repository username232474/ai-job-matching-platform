'use client';

import { type ReactNode, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/contexts/AuthContext';
import { Box, Container, AppBar, Toolbar, Button, Typography, CircularProgress, Divider } from '@mui/material';
import LogoutIcon from '@mui/icons-material/Logout';

export default function EmployerLayout({ children }: { children: ReactNode }) {
  const { user, loading, logout } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!loading && !user) {
      router.push('/login');
    } else if (!loading && user && user.role !== 'employer' && user.role !== 'admin') {
      router.push('/dashboard');
    }
  }, [user, loading, router]);

  const handleLogout = async () => {
    await fetch('/api/logout', { method: 'POST' });
    window.location.replace('/');
  };

  if (loading) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '100vh' }}>
        <CircularProgress />
      </Box>
    );
  }

  if (!user || (user.role !== 'employer' && user.role !== 'admin')) return null;

  return (
    <>
      <AppBar position="static" color="primary" sx={{ mb: 4 }}>
        <Container maxWidth="xl">
          <Toolbar disableGutters sx={{ gap: 1, flexWrap: 'nowrap', py: 1, overflowX: 'auto', '&::-webkit-scrollbar': { display: 'none' } }}>
            <Typography variant="h6" sx={{ fontWeight: 700, flexShrink: 0, mr: 1 }}>
              Employer Studio
            </Typography>
            <Button color="inherit" component={Link} href="/employer/dashboard" sx={{ flexShrink: 0, fontSize: { xs: '0.75rem', sm: '0.875rem' } }}>Dashboard</Button>
            <Button color="inherit" component={Link} href="/employer/pipeline" sx={{ flexShrink: 0, fontSize: { xs: '0.75rem', sm: '0.875rem' } }}>Pipeline</Button>
            <Button color="inherit" component={Link} href="/employer/insights" sx={{ flexShrink: 0, fontSize: { xs: '0.75rem', sm: '0.875rem' } }}>Insights</Button>
            <Button color="inherit" component={Link} href="/employer/compare" sx={{ flexShrink: 0, fontSize: { xs: '0.75rem', sm: '0.875rem' } }}>Compare</Button>
            <Button color="inherit" component={Link} href="/employer/talent-pool" sx={{ flexShrink: 0, fontSize: { xs: '0.75rem', sm: '0.875rem' } }}>Talent Pool</Button>
            <Button color="inherit" component={Link} href="/employer/interviews" sx={{ flexShrink: 0, fontSize: { xs: '0.75rem', sm: '0.875rem' } }}>Interviews</Button>
            <Button color="inherit" component={Link} href="/employer/jobs" sx={{ flexShrink: 0, fontSize: { xs: '0.75rem', sm: '0.875rem' } }}>Jobs</Button>
            <Divider orientation="vertical" flexItem sx={{ borderColor: 'rgba(255,255,255,0.3)', mx: 0.5 }} />
            <Button
              color="inherit"
              onClick={handleLogout}
              startIcon={<LogoutIcon />}
              sx={{ flexShrink: 0, fontSize: { xs: '0.75rem', sm: '0.875rem' }, opacity: 0.85, '&:hover': { opacity: 1, bgcolor: 'rgba(255,255,255,0.12)' } }}
            >
              Logout
            </Button>
          </Toolbar>
        </Container>
      </AppBar>
      <Container maxWidth="xl" sx={{ pb: 6, px: { xs: 2, sm: 3 } }}>{children}</Container>
    </>
  );
}
