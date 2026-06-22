'use client';

import { useState, useEffect, useCallback, useMemo } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { useRouter } from 'next/navigation';
import {
  Container,
  Box,
  Typography,
  Button,
  Paper,
  Grid,
  CircularProgress,
  Chip,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
} from '@mui/material';
import WorkIcon from '@mui/icons-material/Work';
import TrendingUpIcon from '@mui/icons-material/TrendingUp';
import PeopleIcon from '@mui/icons-material/People';
import AddIcon from '@mui/icons-material/Add';
import { AppShell } from '@/components/layout/AppShell';
import { JobSeekerHome } from '@/src/frontend/components/dashboard/JobSeekerHome';
import { StatCard } from '@/components/dashboard/StatCard';
import { brandGradient } from '@frontend/lib/theme/brand';

export default function DashboardPage() {
  const { user, loading: authLoading } = useAuth();
  const router = useRouter();
  const [myJobs, setMyJobs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({
    totalJobs: 0,
    totalApplications: 0,
    matchScore: 95,
    profileComplete: 0,
  });

  const fetchMyJobs = useCallback(async () => {
    try {
      const res = await fetch('/api/jobs/my');
      if (res.ok) {
        const data = await res.json();
        setMyJobs(data.jobs || []);
        setStats(prev => ({ ...prev, totalJobs: data.jobs?.length || 0 }));
      }
    } catch (error) {
      console.error('Error fetching my jobs:', error);
    }
  }, []);

  const fetchStats = useCallback(async () => {
    try {
      const res = await fetch('/api/user/stats');
      if (res.ok) {
        const data = await res.json();
        if (data.stats) {
          setStats(prev => ({ ...prev, ...data.stats }));
        }
      }
    } catch (error) {
      console.error('Error fetching stats:', error);
    }
  }, []);

  const handlePostJob = useCallback(() => {
    router.push('/jobs/create');
  }, [router]);

  const handleViewAllJobs = useCallback(() => {
    router.push('/employer/jobs');
  }, [router]);

  const handleViewJob = useCallback((jobId: string) => {
    router.push(`/jobs/${jobId}`);
  }, [router]);

  const memoizedJobRows = useMemo(() => {
    return myJobs.slice(0, 5).map((job: any) => (
      <TableRow key={job.id} hover sx={{ '&:hover': { bgcolor: '#f8fafc' } }}>
        <TableCell>
          <Typography variant="subtitle2" sx={{ fontWeight: 600 }}>{job.title}</Typography>
        </TableCell>
        <TableCell>{job.location || 'Remote'}</TableCell>
        <TableCell><Chip label={job.job_type} size="small" variant="outlined" sx={{ borderRadius: 1 }} /></TableCell>
        <TableCell><Chip label={job.applications_count || 0} size="small" color="primary" sx={{ borderRadius: 1 }} /></TableCell>
        <TableCell>
          <Chip
            label={job.is_active ? 'Active' : 'Paused'}
            size="small"
            color={job.is_active ? 'success' : 'default'}
            sx={{ borderRadius: 1 }}
          />
        </TableCell>
        <TableCell>{new Date(job.created_at).toLocaleDateString()}</TableCell>
        <TableCell align="center">
          <Button
            size="small"
            onClick={() => handleViewJob(job.id)}
            sx={{ borderRadius: 2 }}
          >
            View
          </Button>
        </TableCell>
      </TableRow>
    ));
  }, [myJobs, handleViewJob]);

  useEffect(() => {
    if (!authLoading && !user) {
      router.push('/login');
    }
    if (user && user.role === 'admin') {
      router.replace('/admin');
      return;
    }
    if (user) {
      const fetchData = async () => {
        setLoading(true);
        const promises = [];

        if (user.role === 'employer') {
          promises.push(fetchMyJobs());
        }
        // job seekers: JobSeekerHome handles its own data — no loading needed here
        if (user.role !== 'job_seeker' && user.role !== 'candidate') {
          promises.push(fetchStats());
        }

        await Promise.all(promises);
        setLoading(false);
      };

      fetchData();
    }
  }, [user, authLoading, fetchMyJobs, fetchStats, router]);

  // While auth is resolving, show nothing (avoids flash of wrong content)
  if (authLoading) {
    return (
      <AppShell>
        <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '40vh' }}>
          <CircularProgress />
        </Box>
      </AppShell>
    );
  }

  if (!user) return null;

  // Job seekers render immediately — JobSeekerHome handles its own loading state
  if (user.role === 'job_seeker' || user.role === 'candidate') {
    return (
      <AppShell maxWidth="lg" noPadding>
        <JobSeekerHome userName={user.name} />
      </AppShell>
    );
  }

  // Employer / other roles wait for data
  if (loading) {
    return (
      <AppShell>
        <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '40vh' }}>
          <CircularProgress />
        </Box>
      </AppShell>
    );
  }

  // EMPLOYER DASHBOARD
  if (user.role === 'employer') {
    return (
      <AppShell maxWidth="lg" noPadding>
        <Box sx={{ background: brandGradient, color: 'white', py: 5, px: 3 }}>
          <Typography variant="h4" sx={{ fontWeight: 800, mb: 1 }}>
            Employer hub — {user.name.split(' ')[0]}
          </Typography>
          <Typography variant="body1" sx={{ opacity: 0.92 }}>
            AI-ranked applicants, pipelines, and hiring intelligence.
          </Typography>
        </Box>

        <Container sx={{ py: 4 }}>
          <Grid container spacing={2} sx={{ mb: 4 }}>
            <Grid size={{ xs: 12, sm: 4 }}>
              <StatCard
                icon={<WorkIcon />}
                value={stats.totalJobs}
                label="Active job posts"
                accent="#4f46e5"
              />
            </Grid>
            <Grid size={{ xs: 12, sm: 4 }}>
              <StatCard
                icon={<PeopleIcon />}
                value={stats.totalApplications}
                label="Total applications"
                accent="#0d9488"
              />
            </Grid>
            <Grid size={{ xs: 12, sm: 4 }}>
              <StatCard
                icon={<TrendingUpIcon />}
                value={stats.totalJobs > 0 ? Math.round(stats.totalApplications / stats.totalJobs) : 0}
                label="Avg. applicants / job"
                accent="#7c3aed"
              />
            </Grid>
          </Grid>

          <Paper sx={{ p: 3, mb: 4, border: '1px solid', borderColor: 'divider' }}>
            <Typography variant="h6" sx={{ fontWeight: 700, mb: 2 }}>Quick actions</Typography>
            <Box sx={{ display: 'flex', gap: 2, flexWrap: 'wrap' }}>
              <Button
                variant="contained"
                startIcon={<AddIcon />}
                onClick={handlePostJob}
                sx={{ background: brandGradient }}
              >
                Post a new job
              </Button>
              <Button variant="outlined" onClick={handleViewAllJobs}>
                Manage all jobs
              </Button>
            </Box>
          </Paper>

          <Paper sx={{ p: 4, borderRadius: 3, boxShadow: 3 }}>
            <Typography variant="h6" sx={{ fontWeight: 700, mb: 3 }}>Your Recent Jobs</Typography>
            {myJobs.length === 0 ? (
              <Box sx={{ textAlign: 'center', py: 6 }}>
                <Typography color="text.secondary" sx={{ mb: 2 }}>No jobs posted yet.</Typography>
                <Button variant="contained" onClick={handlePostJob} sx={{ background: brandGradient }}>
                  Post your first job
                </Button>
              </Box>
            ) : (
              <TableContainer sx={{ borderRadius: 2 }}>
                <Table>
                  <TableHead sx={{ bgcolor: '#f8fafc' }}>
                    <TableRow>
                      <TableCell sx={{ fontWeight: 600 }}>Job Title</TableCell>
                      <TableCell sx={{ fontWeight: 600 }}>Location</TableCell>
                      <TableCell sx={{ fontWeight: 600 }}>Type</TableCell>
                      <TableCell sx={{ fontWeight: 600 }}>Applications</TableCell>
                      <TableCell sx={{ fontWeight: 600 }}>Status</TableCell>
                      <TableCell sx={{ fontWeight: 600 }}>Posted</TableCell>
                      <TableCell align="center" sx={{ fontWeight: 600 }}>Actions</TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {memoizedJobRows}
                  </TableBody>
                </Table>
              </TableContainer>
            )}
          </Paper>
        </Container>
      </AppShell>
    );
  }
}
