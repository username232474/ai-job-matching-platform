'use client';

import { useState, useEffect } from 'react';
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
import ClientDate from '@/components/ClientDate';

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

  useEffect(() => {
    if (!authLoading && !user) {
      router.push('/login');
    }
    if (user) {
      if (user.role === 'job_seeker') {
        fetchRecommendations();
      } else if (user.role === 'employer') {
        fetchMyJobs();
      }
      fetchStats();
    }
  }, [user, authLoading]);

  const fetchRecommendations = async () => {
    try {
      const res = await fetch('/api/recommendations');
      if (res.ok) {
        const data = await res.json();
        setRecommendations(data.jobs || []);
      }
    } catch (error) {
      console.error('Error fetching recommendations:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchMyJobs = async () => {
    try {
      const res = await fetch('/api/jobs/my');
      if (res.ok) {
        const data = await res.json();
        setMyJobs(data.jobs || []);
        setStats(prev => ({ ...prev, totalJobs: data.jobs?.length || 0 }));
      }
    } catch (error) {
      console.error('Error fetching my jobs:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchStats = async () => {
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
  };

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
        <Box sx={{ bgcolor: '#667eea', color: 'white', py: 4 }}>
          <Container>
            <Typography variant="h4" sx={{ fontWeight: 800 }}>
              Welcome back, {user.name}! 👋
            </Typography>
            <Typography variant="body1" sx={{ mt: 1, opacity: 0.9 }}>
              Manage your job postings and find the best talent.
            </Typography>
          </Container>
        </Box>

        <Container sx={{ py: 4 }}>
          <Grid container spacing={3} sx={{ mb: 4 }}>
            <Grid size={{ xs: 12, sm: 4 }}>
              <Card sx={{ textAlign: 'center', p: 2 }}>
                <WorkIcon sx={{ fontSize: 40, color: '#2196f3' }} />
                <Typography variant="h4" sx={{ fontWeight: 700 }}>{stats.totalJobs}</Typography>
                <Typography variant="body2" color="text.secondary">Total Jobs Posted</Typography>
              </Card>
            </Grid>
            <Grid size={{ xs: 12, sm: 4 }}>
              <Card sx={{ textAlign: 'center', p: 2 }}>
                <PeopleIcon sx={{ fontSize: 40, color: '#4caf50' }} />
                <Typography variant="h4" sx={{ fontWeight: 700 }}>{stats.totalApplications}</Typography>
                <Typography variant="body2" color="text.secondary">Total Applications</Typography>
              </Card>
            </Grid>
            <Grid size={{ xs: 12, sm: 4 }}>
              <Card sx={{ textAlign: 'center', p: 2 }}>
                <TrendingUpIcon sx={{ fontSize: 40, color: '#ff9800' }} />
                <Typography variant="h4" sx={{ fontWeight: 700 }}>{stats.matchScore}%</Typography>
                <Typography variant="body2" color="text.secondary">Avg. Match Score</Typography>
              </Card>
            </Grid>
          </Grid>

          <Paper sx={{ p: 3, mb: 4 }}>
            <Typography variant="h6" sx={{ fontWeight: 600, mb: 2 }}>Quick Actions</Typography>
            <Box sx={{ display: 'flex', gap: 2, flexWrap: 'wrap' }}>
              <Button variant="contained" startIcon={<AddIcon />} onClick={() => router.push('/jobs/create')}>
                Post a New Job
              </Button>
              <Button variant="outlined" onClick={() => router.push('/employer/jobs')}>
                View All Jobs
              </Button>
            </Box>
          </Paper>

          <Paper sx={{ p: 3 }}>
            <Typography variant="h6" sx={{ fontWeight: 600, mb: 2 }}>Your Recent Jobs</Typography>
            {myJobs.length === 0 ? (
              <Box sx={{ textAlign: 'center', py: 4 }}>
                <Typography color="text.secondary">No jobs posted yet.</Typography>
                <Button variant="contained" onClick={() => router.push('/jobs/create')} sx={{ mt: 2 }}>
                  Post Your First Job
                </Button>
              </Box>
            ) : (
              <TableContainer>
                <Table>
                  <TableHead>
                    <TableRow>
                      <TableCell>Job Title</TableCell>
                      <TableCell>Location</TableCell>
                      <TableCell>Type</TableCell>
                      <TableCell>Applications</TableCell>
                      <TableCell>Status</TableCell>
                      <TableCell>Posted</TableCell>
                      <TableCell align="center">Actions</TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {myJobs.slice(0, 5).map((job: any) => (
                      <TableRow key={job.id} hover>
                        <TableCell>
                          <Typography variant="subtitle2" sx={{ fontWeight: 600 }}>{job.title}</Typography>
                        </TableCell>
                        <TableCell>{job.location || 'Remote'}</TableCell>
                        <TableCell><Chip label={job.job_type} size="small" variant="outlined" /></TableCell>
                        <TableCell><Chip label={job.applications_count || 0} size="small" color="primary" /></TableCell>
                        <TableCell>
                          <Chip label={job.is_active ? 'Active' : 'Paused'} size="small" color={job.is_active ? 'success' : 'default'} />
                        </TableCell>
                        <TableCell><ClientDate iso={job.created_at} format="date" /></TableCell>
                        <TableCell align="center">
                          <Button size="small" onClick={() => router.push(`/jobs/${job.id}`)}>View</Button>
                        </TableCell>
                      </TableRow>
                    ))}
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
      <Box sx={{ bgcolor: '#667eea', color: 'white', py: 4 }}>
        <Container>
          <Typography variant="h4" sx={{ fontWeight: 800 }}>
            Welcome back, {user.name}! 👋
          </Typography>
          <Typography variant="body1" sx={{ mt: 1, opacity: 0.9 }}>
            Find your dream job with AI-powered matching.
          </Typography>
        </Container>
      </Box>

      <Container sx={{ py: 4 }}>
        <Grid container spacing={3} sx={{ mb: 4 }}>
          <Grid size={{ xs: 12, sm: 4 }}>
            <Card sx={{ textAlign: 'center', p: 2 }}>
              <PsychologyIcon sx={{ fontSize: 40, color: '#9c27b0' }} />
              <Typography variant="h4" sx={{ fontWeight: 700 }}>AI</Typography>
              <Typography variant="body2" color="text.secondary">Smart Matching</Typography>
            </Card>
          </Grid>
          <Grid size={{ xs: 12, sm: 4 }}>
            <Card sx={{ textAlign: 'center', p: 2 }}>
              <TrendingUpIcon sx={{ fontSize: 40, color: '#ff9800' }} />
              <Typography variant="h4" sx={{ fontWeight: 700 }}>{stats.matchScore}%</Typography>
              <Typography variant="body2" color="text.secondary">Match Accuracy</Typography>
            </Card>
          </Grid>
          <Grid size={{ xs: 12, sm: 4 }}>
            <Card sx={{ textAlign: 'center', p: 2 }}>
              <WorkIcon sx={{ fontSize: 40, color: '#2196f3' }} />
              <Typography variant="h4" sx={{ fontWeight: 700 }}>AI</Typography>
              <Typography variant="body2" color="text.secondary">Powered</Typography>
            </Card>
          </Grid>
        </Grid>

        <Paper sx={{ p: 3 }}>
          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
            <Typography variant="h5" sx={{ fontWeight: 700 }}>🤖 AI Recommended Jobs</Typography>
            <Chip label="Based on your skills" color="primary" />
          </Box>
          
          {recommendations.length === 0 ? (
            <Box sx={{ textAlign: 'center', py: 4 }}>
              <Typography color="text.secondary">
                Complete your profile with skills to get personalized job recommendations.
              </Typography>
              <Button variant="contained" onClick={() => router.push('/profile')} sx={{ mt: 2 }}>
                Complete Profile
              </Button>
            </Box>
          ) : (
            recommendations.map((job: any) => (
              <JobCard key={job.id} {...job} company={job.company} matchScore={job.matchScore} />
            ))
          )}
        </Paper>
      </Container>
    </>
  );
}
