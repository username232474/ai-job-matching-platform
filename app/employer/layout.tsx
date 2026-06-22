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
    await logout();
    router.push('/');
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
        <Container>
          <Toolbar disableGutters sx={{ gap: 2, flexWrap: 'wrap', py: 1 }}>
            <Typography variant="h6" sx={{ flexGrow: 1, fontWeight: 700 }}>
              Employer Studio
            </Typography>
            <Button color="inherit" component={Link} href="/employer/dashboard">Dashboard</Button>
            <Button color="inherit" component={Link} href="/employer/pipeline">Pipeline</Button>
            <Button color="inherit" component={Link} href="/employer/insights">Insights</Button>
            <Button color="inherit" component={Link} href="/employer/compare">Compare</Button>
            <Button color="inherit" component={Link} href="/employer/talent-pool">Talent Pool</Button>
            <Button color="inherit" component={Link} href="/employer/interviews">Interviews</Button>
            <Button color="inherit" component={Link} href="/employer/jobs">Jobs</Button>
            <Divider orientation="vertical" flexItem sx={{ borderColor: 'rgba(255,255,255,0.3)', mx: 0.5 }} />
            <Button
              color="inherit"
              onClick={handleLogout}
              startIcon={<LogoutIcon />}
              sx={{
                opacity: 0.85,
                '&:hover': { opacity: 1, bgcolor: 'rgba(255,255,255,0.12)' },
              }}
            >
              Logout
            </Button>
          </Toolbar>
        </Container>
      </AppBar>
      <Container sx={{ pb: 6 }}>{children}</Container>
    </>
  );
}
