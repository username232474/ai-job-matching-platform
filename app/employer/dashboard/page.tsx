'use client';

import { useEffect, useState } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { useRouter } from 'next/navigation';
import {
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  CircularProgress,
  Container,
  Paper,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Typography,
} from '@mui/material';
import { AppShell } from '@/components/layout/AppShell';

interface AnalyticsPayload {
  activeJobs: number;
  totalApplications: number;
  averageMatch: number;
  avgTimeToHireDays: number;
  pipeline: Record<string, number>;
  topJobs: Array<{ id: number; title: string; application_count: number; avg_match: number | null }>;
}

export default function EmployerDashboardPage() {
  const { user, loading: authLoading } = useAuth();
  const router = useRouter();
  const [analytics, setAnalytics] = useState<AnalyticsPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!authLoading && !user) {
      router.push('/login');
      return;
    }

    if (user && user.role !== 'employer') {
      router.push('/dashboard');
      return;
    }

    if (user) {
      fetchAnalytics();
    }
  }, [user, authLoading]);

  const fetchAnalytics = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/employer/analytics');
      if (!res.ok) {
        const data = await res.json();
        throw new Error(data?.error || 'Unable to load analytics');
      }
      const data = await res.json();
      setAnalytics(data.analytics);
    } catch (err: any) {
      setError(err.message || 'Failed to load analytics');
    } finally {
      setLoading(false);
    }
  };

  if (authLoading || loading) {
    return (
      <AppShell maxWidth="lg">
        <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '60vh' }}>
          <CircularProgress />
        </Box>
      </AppShell>
    );
  }

  if (!user || user.role !== 'employer') return null;

  return (
    <AppShell maxWidth="lg">
      <Box sx={{ mb: 4 }}>
        <Typography variant="h4" sx={{ fontWeight: 800, mb: 1 }}>
          Employer Insights
        </Typography>
        <Typography color="text.secondary">Track hiring performance, pipeline health, and recommended actions for your open roles.</Typography>
      </Box>

      {error && (
        <Paper sx={{ p: 3, mb: 4, bgcolor: '#ffebee' }}>
          <Typography color="error">{error}</Typography>
        </Paper>
      )}

      <Box sx={{ display: 'grid', gap: 3, mb: 4, gridTemplateColumns: { xs: '1fr', md: 'repeat(4, minmax(0, 1fr))' } }}>
        <Card sx={{ p: 2 }}>
          <Typography variant="subtitle2" color="text.secondary" gutterBottom>
            Active Jobs
          </Typography>
          <Typography variant="h3" sx={{ fontWeight: 700 }}>{analytics?.activeJobs ?? 0}</Typography>
        </Card>
        <Card sx={{ p: 2 }}>
          <Typography variant="subtitle2" color="text.secondary" gutterBottom>
            Applications
          </Typography>
          <Typography variant="h3" sx={{ fontWeight: 700 }}>{analytics?.totalApplications ?? 0}</Typography>
        </Card>
        <Card sx={{ p: 2 }}>
          <Typography variant="subtitle2" color="text.secondary" gutterBottom>
            Avg. Match Score
          </Typography>
          <Typography variant="h3" sx={{ fontWeight: 700 }}>{analytics?.averageMatch?.toFixed(0) ?? 0}%</Typography>
        </Card>
        <Card sx={{ p: 2 }}>
          <Typography variant="subtitle2" color="text.secondary" gutterBottom>
            Avg. Time to Hire
          </Typography>
          <Typography variant="h3" sx={{ fontWeight: 700 }}>{analytics?.avgTimeToHireDays?.toFixed(1) ?? 0}d</Typography>
        </Card>
      </Box>

      <Box sx={{ display: 'grid', gap: 3, mb: 4, gridTemplateColumns: { xs: '1fr', sm: 'repeat(2, minmax(0, 1fr))', md: 'repeat(4, minmax(0, 1fr))' } }}>
        {Object.entries(analytics?.pipeline ?? {}).map(([status, count]) => (
          <Paper sx={{ p: 3, height: '100%' }} key={status}>
            <Typography variant="subtitle2" color="text.secondary" gutterBottom>
              {status.replace('_', ' ').toUpperCase()}
            </Typography>
            <Typography variant="h4" sx={{ fontWeight: 700 }}>{count}</Typography>
          </Paper>
        ))}
      </Box>

      <Paper sx={{ p: 3, mb: 4 }}>
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3, flexWrap: 'wrap', gap: 2 }}>
          <Typography variant="h6" sx={{ fontWeight: 700 }}>Top Performing Jobs</Typography>
          <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
            <Button variant="contained" onClick={() => router.push('/employer/pipeline')}>Review Pipeline</Button>
            <Button variant="outlined" onClick={() => router.push('/employer/insights')}>View Insights</Button>
          </Box>
        </Box>
        <TableContainer>
          <Table>
            <TableHead>
              <TableRow>
                <TableCell>Job Title</TableCell>
                <TableCell>Applications</TableCell>
                <TableCell>Avg. Match</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {analytics?.topJobs.map(job => (
                <TableRow key={job.id} hover>
                  <TableCell>{job.title}</TableCell>
                  <TableCell>{job.application_count}</TableCell>
                  <TableCell>{job.avg_match ? `${Number(job.avg_match).toFixed(0)}%` : '—'}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      </Paper>

      <Box sx={{ display: 'grid', gap: 3, gridTemplateColumns: { xs: '1fr', md: '1fr 2fr' } }}>
        <Card sx={{ p: 3 }}>
          <Typography variant="h6" sx={{ fontWeight: 700, mb: 1 }}>Quick Actions</Typography>
          <Button fullWidth variant="contained" sx={{ mb: 1 }} onClick={() => router.push('/employer/jobs')}>
            Manage Jobs
          </Button>
          <Button fullWidth variant="outlined" sx={{ mb: 1 }} onClick={() => router.push('/employer/pipeline')}>
            Review Candidates
          </Button>
          <Button fullWidth variant="outlined" sx={{ mb: 1 }} onClick={() => router.push('/employer/insights')}>
            Recommendations
          </Button>
          <Button fullWidth variant="outlined" onClick={() => router.push('/employer/compare')}>
            Compare Candidates
          </Button>
        </Card>
        <Card sx={{ p: 3 }}>
          <Typography variant="h6" sx={{ fontWeight: 700, mb: 1 }}>Employer Intelligence</Typography>
          <Typography color="text.secondary">
            Use these analytics to improve hiring velocity, compare candidate fit, and focus on jobs with the strongest applicant momentum.
          </Typography>
          <Box sx={{ mt: 2 }}>
            <Chip label="AI hiring intelligence" color="primary" sx={{ mr: 1, mb: 1 }} />
            <Chip label="Pipeline visibility" sx={{ mr: 1, mb: 1 }} />
            <Chip label="Match score insights" sx={{ mr: 1, mb: 1 }} />
          </Box>
        </Card>
      </Box>
    </AppShell>
  );
}
