'use client';

import { useEffect, useState, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { Grid, Typography, Box, Alert, CircularProgress } from '@mui/material';
import { useAuth } from '@/contexts/AuthContext';
import { AppShell } from '@/components/layout/AppShell';
import { JobFiltersSidebar } from '@/components/jobs/JobFiltersSidebar';
import { JobCard } from '@/components/jobs/JobCard';
import { fetchJobs } from '@/lib/api/jobs';
import type { Job, JobFilters } from '@/lib/types/jobs';

const EMPTY_FILTERS: JobFilters = {};

export default function JobsPage() {
  const { user, loading: authLoading } = useAuth();
  const router = useRouter();
  const [filters, setFilters] = useState<JobFilters>(EMPTY_FILTERS);
  const [appliedFilters, setAppliedFilters] = useState<JobFilters>(EMPTY_FILTERS);
  const [jobs, setJobs] = useState<Job[]>([]);
  const [loading, setLoading] = useState(true);
  const [usingMock, setUsingMock] = useState(false);

  const loadJobs = useCallback(async (f: JobFilters) => {
    setLoading(true);
    try {
      const res = await fetch(
        `/api/jobs?${new URLSearchParams(
          Object.entries(f).filter(([, v]) => v != null && v !== '') as [string, string][]
        )}`,
        { credentials: 'include' }
      );
      setUsingMock(!res.ok);
      const list = await fetchJobs(f);
      setJobs(list);
    } catch {
      setUsingMock(true);
      setJobs(await fetchJobs(f));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!authLoading && !user) router.push('/login');
  }, [user, authLoading, router]);

  useEffect(() => {
    if (user) loadJobs(appliedFilters);
  }, [user, appliedFilters, loadJobs]);

  if (authLoading || !user) return null;

  return (
    <AppShell maxWidth="xl">
      <Typography variant="h4" gutterBottom>
        Browse jobs
      </Typography>
      <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
        Semantic matches powered by AI — filter to find roles that fit you.
      </Typography>

      {usingMock && (
        <Alert severity="info" sx={{ mb: 2 }}>
          Jobs API not available yet — showing sample listings. Abebech&apos;s{' '}
          <code>/api/jobs</code> will replace these automatically.
        </Alert>
      )}

      <Grid container spacing={3}>
        <Grid size={{ xs: 12, md: 3 }}>
          <JobFiltersSidebar
            filters={filters}
            onChange={setFilters}
            onApply={() => setAppliedFilters({ ...filters })}
            onReset={() => {
              setFilters(EMPTY_FILTERS);
              setAppliedFilters(EMPTY_FILTERS);
            }}
          />
        </Grid>
        <Grid size={{ xs: 12, md: 9 }}>
          {loading ? (
            <Box sx={{ textAlign: 'center', py: 8 }}>
              <CircularProgress />
            </Box>
          ) : jobs.length === 0 ? (
            <Typography color="text.secondary">No jobs match your filters.</Typography>
          ) : (
            jobs.map((job) => <JobCard key={job.id} job={job} />)
          )}
        </Grid>
      </Grid>
    </AppShell>
  );
}
