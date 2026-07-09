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
import { AppShell } from '@/components/layout/AppShell';
import { ApplyButton, loadAppliedState } from '@/components/applications/ApplyButton';
import { JobMatchInsights } from '@/components/matching/JobMatchInsights';
import { SaveJobButton } from '@/components/jobs/SaveJobButton';

interface PageProps {
  params: Promise<{ id: string }>;
}

export default function JobDetailPage({ params }: PageProps) {
  const { user } = useAuth();
  const router = useRouter();
  const [jobId, setJobId] = useState<string | null>(null);
  const [job, setJob] = useState<Record<string, unknown> | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [applied, setApplied] = useState(false);
  const [applicationId, setApplicationId] = useState<string | null>(null);

  const isJobSeeker =
    !!user &&
    (user.role === 'job_seeker' || user.role.toLowerCase().includes('seeker'));

  useEffect(() => {
    params.then((p) => setJobId(p.id));
  }, [params]);

  const fetchJob = useCallback(async () => {
    if (!jobId) return;
    setLoading(true);
    try {
      const res = await fetch(`/api/jobs?id=${jobId}`);
      const data = await res.json();
      if (res.ok && data.job) {
        setJob(data.job);
      } else {
        setError('Job not found');
      }
    } catch {
      setError('Failed to load job');
    } finally {
      setLoading(false);
    }
  }, [jobId]);

  useEffect(() => {
    if (jobId) fetchJob();
  }, [jobId, fetchJob]);

  useEffect(() => {
    if (!jobId || !isJobSeeker) return;
    loadAppliedState(jobId).then((state) => {
      setApplied(state.applied);
      setApplicationId(state.applicationId);
    });
  }, [jobId, isJobSeeker]);

  const companyName = useMemo(() => {
    if (!job) return 'Company';
    return String(job.company ?? job.companyName ?? job.employer_company ?? 'Company');
  }, [job]);

  const formattedSalary = useMemo(() => {
    if (!job) return 'Competitive';
    const min = job.salary_min ?? job.salaryMin;
    const max = job.salary_max ?? job.salaryMax;
    if (min && max) {
      return `$${Number(min).toLocaleString()} - $${Number(max).toLocaleString()}`;
    }
    if (min) return `$${Number(min).toLocaleString()}+`;
    if (max) return `Up to $${Number(max).toLocaleString()}`;
    return 'Competitive';
  }, [job]);

  const postedDate = useMemo(() => {
    if (!job) return '';
    const raw = job.created_at ?? job.createdAt;
    return raw ? new Date(String(raw)).toLocaleDateString() : '';
  }, [job]);

  const content = () => {
    if (loading) {
      return (
        <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '50vh' }}>
          <CircularProgress />
        </Box>
      );
    }

    if (error || !job) {
      return (
        <Box sx={{ py: 4 }}>
          <Alert severity="error">{error || 'Job not found'}</Alert>
          <Button onClick={() => router.push('/jobs')} sx={{ mt: 2 }}>
            Back to Jobs
          </Button>
        </Box>
      );
    }

    const title = String(job.title ?? '');
    const jobType = String(job.job_type ?? job.jobType ?? 'Full-time');
    const location = String(job.location ?? 'Remote');
    const experienceLevel = job.experience_level ?? job.experienceLevel;

    return (
      <Grid container spacing={4}>
        <Grid size={{ xs: 12, md: 8 }}>
          <Paper sx={{ p: 5, borderRadius: 3, boxShadow: 3 }}>
            <Typography variant="h4" sx={{ fontWeight: 800, mb: 2, color: '#292524' }}>
              {title}
            </Typography>

            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 3 }}>
              <BusinessIcon sx={{ fontSize: 20, color: '#1B4FDB' }} />
              <Typography variant="body1" color="text.secondary" sx={{ fontWeight: 500 }}>
                {companyName}
              </Typography>
            </Box>

            <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 2, mb: 4 }}>
              <Chip icon={<LocationOnIcon />} label={location} variant="outlined" />
              <Chip icon={<AttachMoneyIcon />} label={formattedSalary} variant="outlined" />
              <Chip icon={<WorkIcon />} label={jobType} variant="outlined" />
              {experienceLevel ? <Chip label={String(experienceLevel)} variant="outlined" /> : null}
            </Box>

            <Divider sx={{ my: 3 }} />

            <Typography variant="h6" sx={{ fontWeight: 700, mb: 3 }}>
              Job description
            </Typography>
            <Typography variant="body1" sx={{ whiteSpace: 'pre-wrap', lineHeight: 1.8, color: '#44403C' }}>
              {String(job.description ?? '')}
            </Typography>
          </Paper>

          {isJobSeeker && jobId && (
            <Box sx={{ mt: 3 }}>
              <JobMatchInsights jobId={jobId} enabled />
            </Box>
          )}
        </Grid>

        <Grid size={{ xs: 12, md: 4 }}>
          <Paper sx={{ p: { xs: 2, sm: 4 }, borderRadius: 3, boxShadow: 3, position: "sticky", top: 20 }}>
            <Typography variant="h6" sx={{ fontWeight: 700, mb: 3 }}>
              Job summary
            </Typography>

            <Box sx={{ mb: 3 }}>
              <Typography variant="body2" color="text.secondary">
                Posted
              </Typography>
              <Typography variant="body1" sx={{ fontWeight: 600 }}>
                {postedDate}
              </Typography>
            </Box>

            <Divider sx={{ my: 3 }} />

            {isJobSeeker && jobId ? (
              <>
                <ApplyButton
                  jobId={jobId}
                  jobTitle={title}
                  companyName={companyName}
                  initialApplied={applied}
                  initialApplicationId={applicationId}
                  onApplied={(id) => {
                    setApplied(true);
                    setApplicationId(id);
                  }}
                />
                <SaveJobButton jobId={jobId} />
              </>
            ) : user && (user.role === 'employer' || user.role === 'admin') ? (
              <Box sx={{ textAlign: 'center', py: 2 }}>
                <Chip label="Your job posting" color="primary" variant="outlined" sx={{ fontWeight: 600 }} />
                <Typography variant="caption" sx={{ display: 'block', color: 'text.secondary', mt: 1 }}>
                  Job seekers can apply from this page.
                </Typography>
              </Box>
            ) : (
              <Button
                fullWidth
                variant="contained"
                size="large"
                onClick={() => router.push('/login')}
                sx={{
                  py: 1.5,
                  borderRadius: 2,
                  background: 'linear-gradient(135deg, #1B4FDB 0%, #2563EB 100%)',
                }}
              >
                Login to apply
              </Button>
            )}
          </Paper>
        </Grid>
      </Grid>
    );
  };

  if (user) {
    return (
      <AppShell maxWidth="xl">
        <Box sx={{ display: 'flex', alignItems: 'center', mb: 4 }}>
          <IconButton onClick={() => router.back()} sx={{ mr: 2 }}>
            <ArrowBackIcon />
          </IconButton>
          <Typography variant="h5" sx={{ fontWeight: 800 }}>
            Job details
          </Typography>
        </Box>
        {content()}
      </AppShell>
    );
  }

  return (
    <Container maxWidth="xl" sx={{ py: 6 }}>
      <Box sx={{ display: 'flex', alignItems: 'center', mb: 4 }}>
        <IconButton onClick={() => router.back()} sx={{ mr: 2 }}>
          <ArrowBackIcon />
        </IconButton>
        <Typography variant="h5" sx={{ fontWeight: 800 }}>
          Job details
        </Typography>
      </Box>
      {content()}
    </Container>
  );
}
