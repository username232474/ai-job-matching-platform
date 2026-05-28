'use client';

import { useEffect, useState, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { Grid, Typography, Box, Alert, CircularProgress, Button } from '@mui/material';
import { useAuth } from '@/contexts/AuthContext';
import { AppShell } from '@/components/layout/AppShell';
import { JobFilters } from '@/components/jobs/JobFilters';
import { JobCard } from '@/components/jobs/JobCard';
import { fetchJobs } from '@/lib/api/jobs';
import type { Job, JobFilters as JobFiltersType } from '@/lib/types/jobs';

const EMPTY_FILTERS: JobFiltersType = {};
const PAGE_SIZE = 20;

export default function JobsPage() {
  const { user, loading: authLoading } = useAuth();
  const router = useRouter();
  const [filters, setFilters] = useState<JobFiltersType>(EMPTY_FILTERS);
  const [appliedFilters, setAppliedFilters] = useState<JobFiltersType>(EMPTY_FILTERS);
  const [jobs, setJobs] = useState<Job[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [page, setPage] = useState(1);

  const loadJobs = useCallback(async (f: JobFiltersType) => {
    setLoading(true);
    setError('');
    try {
      const list = await fetchJobs({ ...f, page, pageSize: PAGE_SIZE });
      setJobs(list);
    } catch {
      setError('Failed to load jobs');
    } finally {
      setLoading(false);
    }
  }, [page]);

  useEffect(() => {
    if (!authLoading && !user) router.push('/login');
  }, [user, authLoading, router]);

  useEffect(() => {
    if (user) loadJobs(appliedFilters);
  }, [user, appliedFilters, loadJobs]);

  if (authLoading || !user) return null;

  const isEmployer =
    user.role.toUpperCase().includes('EMPLOYER') || user.role.toUpperCase().includes('ADMIN');

  return (
    <AppShell maxWidth="xl">
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
        <Typography variant="h4">
          {isEmployer ? 'Job listings' : 'Browse jobs'}
        </Typography>
        {isEmployer && (
          <Button variant="contained" onClick={() => router.push('/jobs/create')}>
            Post new job
          </Button>
        )}
      </Box>

      {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}

      {jobs.length === 0 && !loading && (
        <Alert severity="info" sx={{ mb: 2 }}>
          No jobs yet. Employers can post jobs, or run{' '}
          <code>npm run db:seed</code> for sample data.
        </Alert>
      )}

      <Grid container spacing={3}>
        <Grid size={{ xs: 12, md: 3 }}>
          <JobFilters
            filters={filters}
            onChange={setFilters}
            onApply={() => {
              setPage(1);
              setAppliedFilters({ ...filters });
            }}
            onReset={() => {
              setFilters(EMPTY_FILTERS);
              setPage(1);
              setAppliedFilters(EMPTY_FILTERS);
            }}
          />
        </Grid>
        <Grid size={{ xs: 12, md: 9 }}>
          {loading ? (
            <Box sx={{ textAlign: 'center', py: 8 }}>
              <CircularProgress />
            </Box>
          ) : (
            <>
              {jobs.map((job) => (
                <JobCard key={job.id} job={job} />
              ))}
              <Box sx={{ display: 'flex', justifyContent: 'center', gap: 1, mt: 2 }}>
                <Button
                  variant="outlined"
                  disabled={page <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                >
                  Previous
                </Button>
                <Button
                  variant="outlined"
                  disabled={jobs.length < PAGE_SIZE}
                  onClick={() => setPage((p) => p + 1)}
                >
                  Next
                </Button>
              </Box>
            </>
          )}
        </Grid>
      </Grid>
    </AppShell>
  );
}
