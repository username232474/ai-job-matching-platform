'use client';

import { useAuth } from '@/contexts/AuthContext';
import { useRouter } from 'next/navigation';
import { useEffect } from 'react';
import {
  Box,
  Typography,
  Button,
  Paper,
  Grid,
  Card,
  CardContent,
} from '@mui/material';
import { AppShell } from '@/components/layout/AppShell';
import { JobRecommendations } from '@/components/dashboard/JobRecommendations';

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
        <Grid size={{ xs: 12, md: user.role === 'job_seeker' ? 8 : 12 }}>
          <Paper sx={{ p: 3, mb: 3 }}>
            <Typography variant="h5" gutterBottom>
              Welcome, {user.name}
            </Typography>
            <Typography variant="body1" sx={{ mb: 2 }}>
              Your account is active as <strong>{user.role.replace('_', ' ')}</strong>.
            </Typography>

            {user.role === 'job_seeker' && (
              <Box sx={{ mt: 2 }}>
                <Button
                  variant="contained"
                  onClick={() => router.push('/profile')}
                  sx={{ mr: 2, mb: 1 }}
                >
                  Complete profile
                </Button>
                <Button variant="outlined" onClick={() => router.push('/jobs')}>
                  Browse jobs
                </Button>
              </Box>
            )}

            {user.role === 'employer' && (
              <Box sx={{ mt: 2 }}>
                <Typography variant="body2" color="text.secondary">
                  Job posting is handled on Abebech&apos;s branch — create jobs via API when merged.
                </Typography>
              </Box>
            )}
          </Paper>
        </Grid>

        {user.role === 'job_seeker' && (
          <>
            <Grid size={{ xs: 12, md: 4 }}>
              <Card>
                <CardContent>
                  <Typography variant="h6" gutterBottom>
                    Profile tip
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    Add skills and experience to improve AI match scores.
                  </Typography>
                  <Button
                    size="small"
                    color="primary"
                    onClick={() => router.push('/profile')}
                    sx={{ mt: 2 }}
                  >
                    Go to profile
                  </Button>
                </CardContent>
              </Card>
            </Grid>
            <Grid size={{ xs: 12 }}>
              <JobRecommendations />
            </Grid>
          </>
        )}
      </Grid>
    </AppShell>
  );
}
