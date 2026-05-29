'use client';

import React, { useEffect, useState, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import {
  Grid,
  Typography,
  Box,
  Alert,
  CircularProgress,
  Button,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
} from '@mui/material';
import BookmarkAddIcon from '@mui/icons-material/BookmarkAdd';
import { useAuth } from '@/contexts/AuthContext';
import { AppShell } from '@/components/layout/AppShell';
import { JobFilters } from '@/components/jobs/JobFilters';
import { JobCard } from '@/components/jobs/JobCard';
import { SavedSearchesList } from '@/components/jobs/SavedSearchesList';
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

  // Saved Searches state
  const [saveDialogOpen, setSaveDialogOpen] = useState(false);
  const [searchName, setSearchName] = useState('');
  const [refreshTrigger, setRefreshTrigger] = useState(0);
  const [saveLoading, setSaveLoading] = useState(false);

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

  const handleSaveSearch = async () => {
    if (!searchName.trim()) return;
    setSaveLoading(true);
    setError('');
    try {
      const res = await fetch('/api/saved-searches', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: searchName,
          query: filters.search || '',
          filters: {
            location: filters.location,
            jobType: filters.jobType,
            experienceLevel: filters.experienceLevel,
            salaryMin: filters.salaryMin,
            remoteOnly: filters.remoteOnly,
          },
        }),
      });

      if (res.ok) {
        setSaveDialogOpen(false);
        setSearchName('');
        setRefreshTrigger((prev) => prev + 1);
      } else {
        const data = await res.json();
        setError(data.error || 'Failed to save search');
      }
    } catch {
      setError('Network error saving search');
    } finally {
      setSaveLoading(false);
    }
  };

  const handleSelectSavedSearch = (query: string, savedFilters: any) => {
    const newFilters = {
      search: query,
      ...savedFilters,
    };
    setFilters(newFilters);
    setPage(1);
    setAppliedFilters(newFilters);
  };

  return (
    <AppShell maxWidth="xl">
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
        <Typography variant="h4" sx={{ fontWeight: 800 }}>
          {isEmployer ? 'Job Listings' : 'Browse Jobs'}
        </Typography>
        {isEmployer && (
          <Button variant="contained" onClick={() => router.push('/jobs/create')}>
            Post New Job
          </Button>
        )}
      </Box>

      {error && <Alert severity="error" sx={{ mb: 2 }} onClose={() => setError('')}>{error}</Alert>}

      {jobs.length === 0 && !loading && (
        <Alert severity="info" sx={{ mb: 3 }}>
          No jobs match your search parameters. Employers can post jobs, or you can adjust your filters.
        </Alert>
      )}

      <Grid container spacing={3}>
        <Grid size={{ xs: 12, md: 3 }}>
          {/* Saved Searches list */}
          {!isEmployer && (
            <SavedSearchesList
              onSelectSearch={handleSelectSavedSearch}
              refreshTrigger={refreshTrigger}
            />
          )}

          {/* Job Filter Form */}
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

          {/* Save Current Search Button */}
          {!isEmployer && (
            <Button
              variant="outlined"
              startIcon={<BookmarkAddIcon />}
              fullWidth
              sx={{ mt: 2, height: 48 }}
              onClick={() => setSaveDialogOpen(true)}
            >
              Save Current Search
            </Button>
          )}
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
              <Box sx={{ display: 'flex', justifyContent: 'center', gap: 2, mt: 4 }}>
                <Button
                  variant="outlined"
                  disabled={page <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  sx={{ width: 120 }}
                >
                  Previous
                </Button>
                <Button
                  variant="outlined"
                  disabled={jobs.length < PAGE_SIZE}
                  onClick={() => setPage((p) => p + 1)}
                  sx={{ width: 120 }}
                >
                  Next
                </Button>
              </Box>
            </>
          )}
        </Grid>
      </Grid>

      {/* Save Search Dialog */}
      <Dialog open={saveDialogOpen} onClose={() => setSaveDialogOpen(false)} maxWidth="xs" fullWidth>
        <DialogTitle sx={{ fontWeight: 700 }}>Save Search Filters</DialogTitle>
        <DialogContent>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
            Give this search a name to easily run it again from your sidebar dashboard.
          </Typography>
          <TextField
            autoFocus
            fullWidth
            label="Search Name"
            placeholder="e.g. Remote React Jobs in Addis"
            value={searchName}
            onChange={(e) => setSearchName(e.target.value)}
            disabled={saveLoading}
          />
        </DialogContent>
        <DialogActions sx={{ p: 2 }}>
          <Button onClick={() => setSaveDialogOpen(false)} disabled={saveLoading}>
            Cancel
          </Button>
          <Button
            onClick={handleSaveSearch}
            variant="contained"
            disabled={saveLoading || !searchName.trim()}
          >
            {saveLoading ? 'Saving...' : 'Save Search'}
          </Button>
        </DialogActions>
      </Dialog>
    </AppShell>
  );
}
