'use client';

import { useEffect, useState, useCallback, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import {
  Typography,
  Box,
  Alert,
  CircularProgress,
  Card,
  CardContent,
  CardActions,
  Button,
  Chip,
  Grid,
} from '@mui/material';
import BookmarkRemoveIcon from '@mui/icons-material/BookmarkRemove';
import WorkIcon from '@mui/icons-material/Work';
import LocationOnIcon from '@mui/icons-material/LocationOn';
import { useAuth } from '@/contexts/AuthContext';
import { AppShell } from '@/components/layout/AppShell';
import type { Job } from '@shared/types/jobs';

interface SavedJobEntry {
  savedId: string;
  savedAt: string;
  job: Job;
}

export default function SavedJobsPage() {
  const { user, loading: authLoading } = useAuth();
  const router = useRouter();
  const [savedJobs, setSavedJobs] = useState<SavedJobEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [unsaving, setUnsaving] = useState<string | null>(null);

  const loadSavedJobs = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await fetch('/api/saved-jobs');
      if (!res.ok) throw new Error('Failed to load saved jobs');
      const data = await res.json();
      setSavedJobs(data.savedJobs ?? []);
    } catch {
      setError('Failed to load saved jobs');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!authLoading && !user) router.push('/login');
    if (!authLoading && user && user.role !== 'job_seeker') router.push('/dashboard');
  }, [user, authLoading, router]);

  useEffect(() => {
    if (user) loadSavedJobs();
  }, [user, loadSavedJobs]);

  const handleUnsave = useCallback(async (jobId: string) => {
    setUnsaving(jobId);
    try {
      const res = await fetch(`/api/saved-jobs?jobId=${encodeURIComponent(jobId)}`, {
        method: 'DELETE',
      });
      if (!res.ok) throw new Error('Failed to unsave job');
      setSavedJobs((prev) => prev.filter((s) => s.job.id !== jobId));
    } catch {
      setError('Failed to unsave job');
    } finally {
      setUnsaving(null);
    }
  }, []);

  const handleViewJob = useCallback((jobId: string) => {
    router.push(`/jobs/${jobId}`);
  }, [router]);

  const handleBrowseJobs = useCallback(() => {
    router.push('/jobs');
  }, [router]);

  const memoizedJobCards = useMemo(() => {
    return savedJobs.map(({ savedId, savedAt, job }) => (
      <Grid key={savedId} size={{ xs: 12, md: 6 }}>
        <Card variant="outlined" sx={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
          <CardContent sx={{ flexGrow: 1 }}>
            <Typography variant="h6" gutterBottom>
              {job.title}
            </Typography>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5, mb: 0.5 }}>
              <WorkIcon fontSize="small" color="action" />
              <Typography variant="body2" color="text.secondary">
                {job.companyName}
              </Typography>
            </Box>
            {job.location && (
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5, mb: 1 }}>
                <LocationOnIcon fontSize="small" color="action" />
                <Typography variant="body2" color="text.secondary">
                  {job.location}
                </Typography>
              </Box>
            )}
            <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap', mb: 1 }}>
              {job.jobType && (
                <Chip label={job.jobType} size="small" variant="outlined" />
              )}
              {job.experienceLevel && (
                <Chip label={job.experienceLevel} size="small" variant="outlined" />
              )}
              {job.matchScore !== undefined && (
                <Chip
                  label={`${job.matchScore}% match`}
                  size="small"
                  color={job.matchScore >= 70 ? 'success' : 'default'}
                />
              )}
            </Box>
            <Typography variant="caption" color="text.secondary">
              Saved {new Date(savedAt).toLocaleDateString()}
            </Typography>
          </CardContent>
          <CardActions sx={{ justifyContent: 'space-between', px: 2, pb: 2 }}>
            <Button
              size="small"
              variant="contained"
              onClick={() => handleViewJob(job.id)}
            >
              View job
            </Button>
            <Button
              size="small"
              variant="outlined"
              color="error"
              startIcon={<BookmarkRemoveIcon />}
              disabled={unsaving === job.id}
              onClick={() => handleUnsave(job.id)}
            >
              {unsaving === job.id ? 'Removing…' : 'Unsave'}
            </Button>
          </CardActions>
        </Card>
      </Grid>
    ));
  }, [savedJobs, unsaving, handleViewJob, handleUnsave]);

  if (authLoading || !user) return null;

  return (
    <AppShell maxWidth="xl">
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
        <Box>
          <Typography variant="h4" gutterBottom>
            Saved Jobs
          </Typography>
          <Typography variant="body2" color="text.secondary">
            Jobs you&apos;ve bookmarked for later.
          </Typography>
        </Box>
        <Button variant="outlined" onClick={handleBrowseJobs}>
          Browse more jobs
        </Button>
      </Box>

      {error && (
        <Alert severity="error" sx={{ mb: 2 }} onClose={() => setError('')}>
          {error}
        </Alert>
      )}

      {loading ? (
        <Box sx={{ textAlign: 'center', py: 8 }}>
          <CircularProgress />
        </Box>
      ) : savedJobs.length === 0 ? (
        <Alert severity="info">
          You haven&apos;t saved any jobs yet.{' '}
          <Button size="small" onClick={handleBrowseJobs}>
            Browse jobs
          </Button>
        </Alert>
      ) : (
        <Grid container spacing={2}>
          {memoizedJobCards}
        </Grid>
      )}
    </AppShell>
  );
}
