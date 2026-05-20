'use client';

import { useAuth } from '@/contexts/AuthContext';
import { useRouter } from 'next/navigation';
import { useEffect } from 'react';
import {
  Container,
  Box,
  Typography,
  Button,
  Paper,
  AppBar,
  Toolbar,
  Grid,
  Card,
  CardContent,
} from '@mui/material';

interface User {
  id: string;
  email: string;
  name: string;
  role: string;
}

export default function DashboardPage() {
  const { user, loading, logout } = useAuth() as { 
    user: User | null; 
    loading: boolean; 
    logout: () => Promise<void>;
  };
  const router = useRouter();

  useEffect(() => {
    if (!loading && !user) {
      router.push('/login');
    }
  }, [user, loading, router]);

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

  return (
    <>
      <AppBar position="static">
        <Toolbar>
          <Typography variant="h6" sx={{ flexGrow: 1 }}>
            AI Job Matching Platform
          </Typography>
          <Button color="inherit" onClick={() => router.push('/profile')} sx={{ mr: 2 }}>
            My Profile
          </Button>
          <Typography sx={{ mr: 2 }}>
            {user.name} ({user.role})
          </Typography>
          <Button color="inherit" onClick={logout}>
            Logout
          </Button>
        </Toolbar>
      </AppBar>

      <Container maxWidth="lg">
        <Box sx={{ mt: 4 }}>
          <Typography variant="h4" gutterBottom>
            Dashboard
          </Typography>
          
          <Grid container spacing={3}>
            <Grid item xs={12} md={8}>
              <Paper sx={{ p: 3, mb: 3 }}>
                <Typography variant="h5" gutterBottom>
                  Welcome, {user.name}! 🎉
                </Typography>
                <Typography variant="body1" paragraph>
                  Your account has been successfully created.
                </Typography>
                
                {user.role === 'job_seeker' && (
                  <Box sx={{ mt: 2 }}>
                    <Typography variant="h6" gutterBottom>Quick Actions:</Typography>
                    <Button 
                      variant="contained" 
                      color="primary" 
                      onClick={() => router.push('/profile')}
                      sx={{ mr: 2 }}
                    >
                      Complete Your Profile
                    </Button>
                    <Button 
                      variant="outlined" 
                      color="primary"
                      onClick={() => router.push('/jobs')}
                    >
                      Browse Jobs
                    </Button>
                  </Box>
                )}
                
                {user.role === 'employer' && (
                  <Box sx={{ mt: 2 }}>
                    <Typography variant="h6" gutterBottom>Quick Actions:</Typography>
                    <Button 
                      variant="contained" 
                      color="primary" 
                      onClick={() => router.push('/jobs/create')}
                      sx={{ mr: 2 }}
                    >
                      Post a Job
                    </Button>
                    <Button 
                      variant="outlined" 
                      color="primary"
                      onClick={() => router.push('/candidates')}
                    >
                      Find Candidates
                    </Button>
                  </Box>
                )}
              </Paper>
            </Grid>

            <Grid item xs={12} md={4}>
              <Card>
                <CardContent>
                  <Typography variant="h6" gutterBottom>Profile Status</Typography>
                  <Typography variant="body2" color="textSecondary">
                    Complete your profile to get better job matches!
                  </Typography>
                  <Button 
                    size="small" 
                    color="primary" 
                    onClick={() => router.push('/profile')}
                    sx={{ mt: 2 }}
                  >
                    Go to Profile →
                  </Button>
                </CardContent>
              </Card>
            </Grid>
          </Grid>
        </Box>
      </Container>
    </>
  );
}
