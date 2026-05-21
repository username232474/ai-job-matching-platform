'use client';

import { useAuth } from '@/contexts/AuthContext';
import { useRouter } from 'next/navigation';
import { useEffect } from 'react';
import {
  Typography,
  Button,
  Paper,
  Grid,
  Card,
  CardContent,
  Box,
} from '@mui/material';
import { AppShell } from '@/components/layout/AppShell';
import { JobRecommendations } from '@/components/dashboard/JobRecommendations';
import { TrendingSkills } from '@/components/dashboard/TrendingSkills';

export default function DashboardPage() {
  const { user, loading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!loading && !user) {
      router.push('/login');
    }
  }, [user, loading, router]);

  if (loading || !user) {
    return null;
  }

  return (
    <AppShell>
      <Typography variant="h4" gutterBottom>
        Dashboard
      </Typography>

      <Grid container spacing={3}>
        <Grid size={{ xs: 12, md: user.role.toUpperCase().includes('SEEKER') ? 8 : 12 }}>
          <Paper sx={{ p: 3, mb: 3 }}>
            <Typography variant="h5" gutterBottom>
              Welcome, {user.name}
            </Typography>
            <Typography variant="body1" sx={{ mb: 2 }}>
              Signed in as <strong>{user.role.replace('_', ' ')}</strong>
            </Typography>

            {user.role.toUpperCase().includes('SEEKER') && (
              <Box sx={{ display: 'flex', gap: 2, flexWrap: 'wrap' }}>
                <Button variant="contained" onClick={() => router.push('/profile')}>
                  Complete profile
                </Button>
                <Button variant="outlined" onClick={() => router.push('/jobs')}>
                  Browse jobs
                </Button>
              </Box>
            )}

            {(user.role === 'employer' || user.role === 'admin') && (
              <Box sx={{ display: 'flex', gap: 2, flexWrap: 'wrap' }}>
                <Button variant="contained" onClick={() => router.push('/jobs/create')}>
                  Post a job
                </Button>
                <Button variant="outlined" onClick={() => router.push('/jobs')}>
                  View listings
                </Button>
              </Box>
            )}
          </Paper>
        </Grid>

        {user.role === 'job_seeker' && (
          <Grid size={{ xs: 12, md: 4 }}>
            <Card sx={{ mb: 2 }}>
              <CardContent>
                <Typography variant="h6" gutterBottom>
                  Profile tip
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  More skills = better AI match scores and recommendations.
                </Typography>
                <Button size="small" sx={{ mt: 2 }} onClick={() => router.push('/profile')}>
                  Edit profile
                </Button>
              </CardContent>
            </Card>
          </Grid>
        )}

        {user.role === 'job_seeker' && (
          <Grid size={{ xs: 12, md: 8 }}>
            <JobRecommendations />
          </Grid>
        )}

        <Grid size={{ xs: 12, md: user.role === 'job_seeker' ? 4 : 12 }}>
          <TrendingSkills />
        </Grid>
      </Grid>
    </AppShell>
  );
}
