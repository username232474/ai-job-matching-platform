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
  Chip,
  Divider,
  Grid,
  IconButton,
  Alert,
  CircularProgress,
} from '@mui/material';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import LocationOnIcon from '@mui/icons-material/LocationOn';
import AttachMoneyIcon from '@mui/icons-material/AttachMoney';
import WorkIcon from '@mui/icons-material/Work';
import BusinessIcon from '@mui/icons-material/Business';

interface PageProps {
  params: Promise<{ id: string }>;
}

export default function JobDetailPage({ params }: PageProps) {
  const { user } = useAuth();
  const router = useRouter();
  const [jobId, setJobId] = useState<string | null>(null);
  const [job, setJob] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const handleBack = useCallback(() => {
    router.back();
  }, [router]);

  const handleApply = useCallback(() => {
    if (!user) {
      router.push('/login');
    } else {
      // TODO: Implement apply functionality
      console.log('Apply to job:', jobId);
    }
  }, [user, router, jobId]);

  // Unwrap params
  useEffect(() => {
    const unwrapParams = async () => {
      const resolvedParams = await params;
      setJobId(resolvedParams.id);
    };
    unwrapParams();
  }, [params]);

  // Fetch job
  useEffect(() => {
    if (jobId) {
      fetchJob();
    }
  }, [jobId]);

  const fetchJob = useCallback(async () => {
    try {
      const res = await fetch(`/api/jobs?id=${jobId}`);
      const data = await res.json();
      if (res.ok && data.job) {
        setJob(data.job);
      } else {
        setError('Job not found');
      }
    } catch (err) {
      setError('Failed to load job');
    } finally {
      setLoading(false);
    }
  }, [jobId]);

  if (loading) {
    return (
      <Container>
        <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '60vh' }}>
          <CircularProgress />
        </Box>
      </Container>
    );
  }

  if (error || !job) {
    return (
      <Container>
        <Box sx={{ py: 4 }}>
          <Alert severity="error">{error || 'Job not found'}</Alert>
          <Button onClick={() => router.push('/jobs')} sx={{ mt: 2 }}>
            Back to Jobs
          </Button>
        </Box>
      </Container>
    );
  }

  const formattedSalary = useMemo(() => {
    if (job.salary_min && job.salary_max) {
      return `$${job.salary_min.toLocaleString()} - $${job.salary_max.toLocaleString()}`;
    } else if (job.salary_min) {
      return `$${job.salary_min.toLocaleString()}+`;
    } else if (job.salary_max) {
      return `Up to $${job.salary_max.toLocaleString()}`;
    }
    return 'Competitive';
  }, [job.salary_min, job.salary_max]);

  const postedDate = useMemo(() => {
    return new Date(job.created_at).toLocaleDateString();
  }, [job.created_at]);

  return (
    <Container maxWidth="lg" sx={{ py: 6 }}>
      <Box sx={{ display: 'flex', alignItems: 'center', mb: 4 }}>
        <IconButton
          onClick={handleBack}
          sx={{
            mr: 2,
            bgcolor: '#f8fafc',
            '&:hover': { bgcolor: '#e2e8f0' },
          }}
        >
          <ArrowBackIcon />
        </IconButton>
        <Typography variant="h4" sx={{ fontWeight: 800, color: '#1e293b' }}>
          Job Details
        </Typography>
      </Box>

      <Grid container spacing={4}>
        <Grid size={{ xs: 12, md: 8 }}>
          <Paper sx={{ p: 5, borderRadius: 3, boxShadow: 3 }}>
            <Typography variant="h4" sx={{ fontWeight: 800, mb: 2, color: '#1e293b' }}>
              {job.title}
            </Typography>

            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 3 }}>
              <BusinessIcon sx={{ fontSize: 20, color: '#667eea' }} />
              <Typography variant="body1" color="text.secondary" sx={{ fontWeight: 500 }}>
                {job.company || 'Unknown Company'}
              </Typography>
            </Box>

            <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 2, mb: 4 }}>
              <Chip
                icon={<LocationOnIcon />}
                label={job.location || 'Remote'}
                variant="outlined"
                sx={{ borderRadius: 2, borderColor: '#667eea', color: '#667eea' }}
              />
              <Chip
                icon={<AttachMoneyIcon />}
                label={formattedSalary}
                variant="outlined"
                sx={{ borderRadius: 2, borderColor: '#667eea', color: '#667eea' }}
              />
              <Chip
                icon={<WorkIcon />}
                label={job.job_type || 'Full-time'}
                variant="outlined"
                sx={{ borderRadius: 2, borderColor: '#667eea', color: '#667eea' }}
              />
              {job.experience_level && (
                <Chip
                  label={job.experience_level}
                  variant="outlined"
                  sx={{ borderRadius: 2, borderColor: '#667eea', color: '#667eea' }}
                />
              )}
            </Box>

            <Divider sx={{ my: 3, borderColor: '#e2e8f0' }} />

            <Typography variant="h6" sx={{ fontWeight: 700, mb: 3, color: '#1e293b' }}>
              Job Description
            </Typography>
            <Typography variant="body1" sx={{ whiteSpace: 'pre-wrap', lineHeight: 1.8, color: '#475569' }}>
              {job.description}
            </Typography>
          </Paper>
        </Grid>

        <Grid size={{ xs: 12, md: 4 }}>
          <Paper sx={{ p: 4, borderRadius: 3, boxShadow: 3, position: 'sticky', top: 20 }}>
            <Typography variant="h6" sx={{ fontWeight: 700, mb: 3, color: '#1e293b' }}>
              Job Summary
            </Typography>

            <Box sx={{ mb: 3 }}>
              <Typography variant="body2" color="text.secondary" sx={{ fontWeight: 500, mb: 0.5 }}>
                Posted
              </Typography>
              <Typography variant="body1" sx={{ fontWeight: 600 }}>
                {postedDate}
              </Typography>
            </Box>

            <Divider sx={{ my: 3, borderColor: '#e2e8f0' }} />

            <Button
              fullWidth
              variant="contained"
              size="large"
              onClick={handleApply}
              sx={{
                py: 1.5,
                borderRadius: 2,
                fontWeight: 600,
                background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
                '&:hover': {
                  background: 'linear-gradient(135deg, #5568d3 0%, #653a8a 100%)',
                },
              }}
            >
              {user ? 'Apply Now' : 'Login to Apply'}
            </Button>
          </Paper>
        </Grid>
      </Grid>
    </Container>
  );
}
