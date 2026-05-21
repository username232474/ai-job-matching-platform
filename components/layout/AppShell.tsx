'use client';

import { useAuth } from '@/contexts/AuthContext';
import { useRouter, usePathname } from 'next/navigation';
import {
  AppBar,
  Toolbar,
  Typography,
  Button,
  Box,
  Container,
} from '@mui/material';

export function AppShell({
  children,
  maxWidth = 'lg',
}: {
  children: React.ReactNode;
  maxWidth?: 'sm' | 'md' | 'lg' | 'xl' | false;
}) {
  const { user, loading, logout } = useAuth();
  const router = useRouter();
  const pathname = usePathname();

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

  const nav = (path: string, label: string) => (
    <Button
      color="inherit"
      onClick={() => router.push(path)}
      sx={{
        mr: 1,
        fontWeight: pathname.startsWith(path) ? 700 : 400,
        textDecoration: pathname.startsWith(path) ? 'underline' : 'none',
      }}
    >
      {label}
    </Button>
  );

  return (
    <>
      <AppBar position="static" elevation={1}>
        <Toolbar>
          <Typography
            variant="h6"
            sx={{ flexGrow: 1, cursor: 'pointer' }}
            onClick={() => router.push('/dashboard')}
          >
            AI Job Match
          </Typography>
          {nav('/dashboard', 'Dashboard')}
          {user.role.toUpperCase().includes('SEEKER') && nav('/jobs', 'Jobs')}
          {(user.role.toUpperCase().includes('EMPLOYER') || user.role.toUpperCase().includes('ADMIN')) &&
            nav('/jobs/create', 'Post job')}
          {(user.role.toUpperCase().includes('EMPLOYER') || user.role.toUpperCase().includes('ADMIN')) &&
            nav('/jobs', 'My jobs')}
          {nav('/profile', 'Profile')}
          <Typography variant="body2" sx={{ mr: 2, opacity: 0.9 }}>
            {user.name}
          </Typography>
          <Button color="inherit" onClick={logout}>
            Logout
          </Button>
        </Toolbar>
      </AppBar>
      <Container maxWidth={maxWidth === false ? false : maxWidth} sx={{ py: 4 }}>
        {children}
      </Container>
    </>
  );
}
