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
import ClientDate from '@/components/ClientDate';

interface PageProps {
  params: Promise<{ id: string }>;
}

export default function JobDetailPage({ params }: PageProps) {
  const { user } = useAuth();
  const router = useRouter();
  const [jobId, setJobId] = useState<number | null>(null);
  const [job, setJob] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Unwrap params
  useEffect(() => {
    const unwrapParams = async () => {
      const resolvedParams = await params;
      setJobId(parseInt(resolvedParams.id));
    };
    unwrapParams();
  }, [params]);

  // Fetch job
  useEffect(() => {
    if (jobId) {
      fetchJob();
    }
  }, [jobId]);

  const fetchJob = async () => {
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
  };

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

  const formatSalary = () => {
    if (job.salary_min && job.salary_max) {
      return `$${job.salary_min.toLocaleString()} - $${job.salary_max.toLocaleString()}`;
    } else if (job.salary_min) {
      return `$${job.salary_min.toLocaleString()}+`;
    } else if (job.salary_max) {
      return `Up to $${job.salary_max.toLocaleString()}`;
    }
    return 'Competitive';
  };

  return (
    <Container maxWidth="lg" sx={{ py: 4 }}>
      <Box sx={{ display: 'flex', alignItems: 'center', mb: 3 }}>
        <IconButton onClick={() => router.back()} sx={{ mr: 2 }}>
          <ArrowBackIcon />
        </IconButton>
        <Typography variant="h4" sx={{ fontWeight: 800 }}>
          Job Details
        </Typography>
      </Box>

      <Grid container spacing={3}>
        <Grid size={{ xs: 12, md: 8 }}>
          <Paper sx={{ p: 4 }}>
            <Typography variant="h4" sx={{ fontWeight: 700, mb: 1 }}>
              {job.title}
            </Typography>
            
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 2 }}>
              <BusinessIcon sx={{ fontSize: 16, color: 'text.secondary' }} />
              <Typography variant="body1" color="text.secondary">
                {job.company || 'Unknown Company'}
              </Typography>
            </Box>

            <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 2, mb: 3 }}>
              <Chip icon={<LocationOnIcon />} label={job.location || 'Remote'} variant="outlined" />
              <Chip icon={<AttachMoneyIcon />} label={formatSalary()} variant="outlined" />
              <Chip icon={<WorkIcon />} label={job.job_type || 'Full-time'} variant="outlined" />
              {job.experience_level && <Chip label={job.experience_level} variant="outlined" />}
            </Box>

            <Divider sx={{ my: 2 }} />

            <Typography variant="h6" sx={{ fontWeight: 600, mb: 2 }}>
              Job Description
            </Typography>
            <Typography variant="body1" sx={{ whiteSpace: 'pre-wrap', lineHeight: 1.6 }}>
              {job.description}
            </Typography>
          </Paper>
        </Grid>

        <Grid size={{ xs: 12, md: 4 }}>
          <Paper sx={{ p: 3, position: 'sticky', top: 20 }}>
            <Typography variant="h6" sx={{ fontWeight: 600, mb: 2 }}>
              Job Summary
            </Typography>
            
            <Box sx={{ mb: 2 }}>
              <Typography variant="body2" color="text.secondary">Posted</Typography>
              <Typography variant="body1">
                <ClientDate iso={job.created_at} format="date" />
              </Typography>
            </Box>

            <Divider sx={{ my: 2 }} />

            <Button
              fullWidth
              variant="contained"
              size="large"
              onClick={() => router.push('/login')}
              sx={{ bgcolor: '#667eea' }}
            >
              Apply Now
            </Button>
          </Paper>
        </Grid>
      </Grid>
    </Container>
  );
}
