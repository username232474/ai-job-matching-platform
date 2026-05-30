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
  Card,
  CardContent,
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
import PsychologyIcon from '@mui/icons-material/Psychology';
import PeopleIcon from '@mui/icons-material/People';
import AddIcon from '@mui/icons-material/Add';
import JobCard from '@/components/jobs/JobCard';

export default function DashboardPage() {
  const { user, loading: authLoading } = useAuth();
  const router = useRouter();
  const [recommendations, setRecommendations] = useState([]);
  const [myJobs, setMyJobs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({
    totalJobs: 0,
    totalApplications: 0,
    matchScore: 95,
    profileComplete: 0,
  });

  const fetchRecommendations = useCallback(async () => {
    try {
      const res = await fetch('/api/recommendations');
      if (res.ok) {
        const data = await res.json();
        setRecommendations(data.jobs || []);
      }
    } catch (error) {
      console.error('Error fetching recommendations:', error);
    }
  }, []);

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

  const handleCompleteProfile = useCallback(() => {
    router.push('/profile');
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

  const memoizedRecommendations = useMemo(() => {
    return recommendations.map((job: any) => (
      <JobCard key={job.id} {...job} company={job.company} matchScore={job.matchScore} />
    ));
  }, [recommendations]);

  useEffect(() => {
    if (!authLoading && !user) {
      router.push('/login');
    }
    if (user) {
      const fetchData = async () => {
        setLoading(true);
        const promises = [];

        if (user.role === 'job_seeker') {
          promises.push(fetchRecommendations());
        } else if (user.role === 'employer') {
          promises.push(fetchMyJobs());
        }
        promises.push(fetchStats());

        await Promise.all(promises);
        setLoading(false);
      };

      fetchData();
    }
  }, [user, authLoading, fetchRecommendations, fetchMyJobs, fetchStats, router]);

  if (loading || authLoading) {
    return (
      <Container>
        <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '60vh' }}>
          <CircularProgress />
        </Box>
      </Container>
    );
  }

  if (!user) return null;

  // EMPLOYER DASHBOARD
  if (user.role === 'employer') {
    return (
      <>
        <Box
          sx={{
            background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
            color: 'white',
            py: 6,
          }}
        >
          <Container>
            <Typography variant="h4" sx={{ fontWeight: 800, mb: 1 }}>
              Welcome back, {user.name}! 👋
            </Typography>
            <Typography variant="body1" sx={{ opacity: 0.95 }}>
              Manage your job postings and find the best talent.
            </Typography>
          </Container>
        </Box>

        <Container sx={{ py: 6 }}>
          <Grid container spacing={3} sx={{ mb: 6 }}>
            <Grid size={{ xs: 12, sm: 4 }}>
              <Card
                sx={{
                  textAlign: 'center',
                  p: 3,
                  borderRadius: 3,
                  boxShadow: 3,
                  '&:hover': { transform: 'translateY(-4px)', boxShadow: 6 },
                  transition: 'all 0.3s',
                }}
              >
                <WorkIcon sx={{ fontSize: 48, color: '#2196f3', mb: 1 }} />
                <Typography variant="h4" sx={{ fontWeight: 700 }}>{stats.totalJobs}</Typography>
                <Typography variant="body2" color="text.secondary">Total Jobs Posted</Typography>
              </Card>
            </Grid>
            <Grid size={{ xs: 12, sm: 4 }}>
              <Card
                sx={{
                  textAlign: 'center',
                  p: 3,
                  borderRadius: 3,
                  boxShadow: 3,
                  '&:hover': { transform: 'translateY(-4px)', boxShadow: 6 },
                  transition: 'all 0.3s',
                }}
              >
                <PeopleIcon sx={{ fontSize: 48, color: '#4caf50', mb: 1 }} />
                <Typography variant="h4" sx={{ fontWeight: 700 }}>{stats.totalApplications}</Typography>
                <Typography variant="body2" color="text.secondary">Total Applications</Typography>
              </Card>
            </Grid>
            <Grid size={{ xs: 12, sm: 4 }}>
              <Card
                sx={{
                  textAlign: 'center',
                  p: 3,
                  borderRadius: 3,
                  boxShadow: 3,
                  '&:hover': { transform: 'translateY(-4px)', boxShadow: 6 },
                  transition: 'all 0.3s',
                }}
              >
                <TrendingUpIcon sx={{ fontSize: 48, color: '#ff9800', mb: 1 }} />
                <Typography variant="h4" sx={{ fontWeight: 700 }}>{stats.matchScore}%</Typography>
                <Typography variant="body2" color="text.secondary">Avg. Match Score</Typography>
              </Card>
            </Grid>
          </Grid>

          <Paper sx={{ p: 4, mb: 6, borderRadius: 3, boxShadow: 3 }}>
            <Typography variant="h6" sx={{ fontWeight: 700, mb: 3 }}>Quick Actions</Typography>
            <Box sx={{ display: 'flex', gap: 2, flexWrap: 'wrap' }}>
              <Button
                variant="contained"
                startIcon={<AddIcon />}
                onClick={handlePostJob}
                sx={{
                  py: 1.5,
                  px: 3,
                  borderRadius: 2,
                  background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
                  '&:hover': {
                    background: 'linear-gradient(135deg, #5568d3 0%, #653a8a 100%)',
                  },
                }}
              >
                Post a New Job
              </Button>
              <Button
                variant="outlined"
                onClick={handleViewAllJobs}
                sx={{ py: 1.5, px: 3, borderRadius: 2, borderColor: '#667eea', color: '#667eea' }}
              >
                View All Jobs
              </Button>
            </Box>
          </Paper>

          <Paper sx={{ p: 4, borderRadius: 3, boxShadow: 3 }}>
            <Typography variant="h6" sx={{ fontWeight: 700, mb: 3 }}>Your Recent Jobs</Typography>
            {myJobs.length === 0 ? (
              <Box sx={{ textAlign: 'center', py: 6 }}>
                <Typography color="text.secondary" sx={{ mb: 2 }}>No jobs posted yet.</Typography>
                <Button
                  variant="contained"
                  onClick={handlePostJob}
                  sx={{
                    py: 1.5,
                    px: 3,
                    borderRadius: 2,
                    background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
                    '&:hover': {
                      background: 'linear-gradient(135deg, #5568d3 0%, #653a8a 100%)',
                    },
                  }}
                >
                  Post Your First Job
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
      </>
    );
  }

  // JOB SEEKER DASHBOARD
  return (
    <>
      <Box
        sx={{
          background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
          color: 'white',
          py: 6,
        }}
      >
        <Container>
          <Typography variant="h4" sx={{ fontWeight: 800, mb: 1 }}>
            Welcome back, {user.name}! 👋
          </Typography>
          <Typography variant="body1" sx={{ opacity: 0.95 }}>
            Find your dream job with AI-powered matching.
          </Typography>
        </Container>
      </Box>

      <Container sx={{ py: 6 }}>
        <Grid container spacing={3} sx={{ mb: 6 }}>
          <Grid size={{ xs: 12, sm: 4 }}>
            <Card
              sx={{
                textAlign: 'center',
                p: 3,
                borderRadius: 3,
                boxShadow: 3,
                '&:hover': { transform: 'translateY(-4px)', boxShadow: 6 },
                transition: 'all 0.3s',
              }}
            >
              <PsychologyIcon sx={{ fontSize: 48, color: '#9c27b0', mb: 1 }} />
              <Typography variant="h4" sx={{ fontWeight: 700 }}>AI</Typography>
              <Typography variant="body2" color="text.secondary">Smart Matching</Typography>
            </Card>
          </Grid>
          <Grid size={{ xs: 12, sm: 4 }}>
            <Card
              sx={{
                textAlign: 'center',
                p: 3,
                borderRadius: 3,
                boxShadow: 3,
                '&:hover': { transform: 'translateY(-4px)', boxShadow: 6 },
                transition: 'all 0.3s',
              }}
            >
              <TrendingUpIcon sx={{ fontSize: 48, color: '#ff9800', mb: 1 }} />
              <Typography variant="h4" sx={{ fontWeight: 700 }}>{stats.matchScore}%</Typography>
              <Typography variant="body2" color="text.secondary">Match Accuracy</Typography>
            </Card>
          </Grid>
          <Grid size={{ xs: 12, sm: 4 }}>
            <Card
              sx={{
                textAlign: 'center',
                p: 3,
                borderRadius: 3,
                boxShadow: 3,
                '&:hover': { transform: 'translateY(-4px)', boxShadow: 6 },
                transition: 'all 0.3s',
              }}
            >
              <WorkIcon sx={{ fontSize: 48, color: '#2196f3', mb: 1 }} />
              <Typography variant="h4" sx={{ fontWeight: 700 }}>AI</Typography>
              <Typography variant="body2" color="text.secondary">Powered</Typography>
            </Card>
          </Grid>
        </Grid>

        <Paper sx={{ p: 4, borderRadius: 3, boxShadow: 3 }}>
          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 4, flexWrap: 'wrap', gap: 2 }}>
            <Typography variant="h5" sx={{ fontWeight: 700 }}>🤖 AI Recommended Jobs</Typography>
            <Chip label="Based on your skills" color="primary" sx={{ borderRadius: 2 }} />
          </Box>

          {recommendations.length === 0 ? (
            <Box sx={{ textAlign: 'center', py: 8 }}>
              <Typography color="text.secondary" sx={{ mb: 3, fontSize: '1.1rem' }}>
                Complete your profile with skills to get personalized job recommendations.
              </Typography>
              <Button
                variant="contained"
                onClick={handleCompleteProfile}
                sx={{
                  py: 1.5,
                  px: 4,
                  borderRadius: 2,
                  background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
                  '&:hover': {
                    background: 'linear-gradient(135deg, #5568d3 0%, #653a8a 100%)',
                  },
                }}
              >
                Complete Profile
              </Button>
            </Box>
          ) : (
            memoizedRecommendations
          )}
        </Paper>
      </Container>
    </>
  );
}
