'use client';

import { useEffect, useState, useCallback, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import {
  Typography, Box, Paper, Table, TableBody, TableCell,
  TableContainer, TableHead, TableRow, Button, Alert,
  CircularProgress, Pagination,
} from '@mui/material';
import { useAuth } from '@/contexts/AuthContext';
import { AppShell } from '@/components/layout/AppShell';
import { ApplicationStatus } from '@/components/applications/ApplicationStatus';
import { fetchApplications, withdrawApplication } from '@frontend/lib/api/applications';
import type { ApplicationWithJob } from '@shared/types/jobs';

const PAGE_SIZE = 6;

export default function ApplicationsPage() {
  const { user, loading: authLoading } = useAuth();
  const router = useRouter();
  const [applications, setApplications] = useState<ApplicationWithJob[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [page, setPage] = useState(1);

  const fetchApplicationsData = useCallback(async () => {
    if (!user) return;
    if (!user.role.toUpperCase().includes('SEEKER')) { setLoading(false); return; }
    fetchApplications()
      .then(setApplications)
      .catch(() => setError('Failed to load applications'))
      .finally(() => setLoading(false));
  }, [user]);

  useEffect(() => { if (!authLoading && !user) router.push('/login'); }, [user, authLoading, router]);
  useEffect(() => { fetchApplicationsData(); }, [fetchApplicationsData]);

  if (authLoading || !user) return null;

  if (!user.role.toUpperCase().includes('SEEKER')) {
    return <AppShell><Alert severity="warning">This page is for job seekers only.</Alert></AppShell>;
  }

  const handleWithdraw = async (applicationId: string) => {
    if (!confirm('Withdraw this application?')) return;
    try {
      await withdrawApplication(applicationId);
      setApplications((prev) => prev.filter((a) => a.id !== applicationId));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to withdraw');
    }
  };

  const handleViewJob = (jobId: string) => router.push(`/jobs/${jobId}`);
  const handleBrowseJobs = () => router.push('/jobs');
  const handlePageChange = (_: React.ChangeEvent<unknown>, value: number) => {
    setPage(value);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const totalPages = Math.ceil(applications.length / PAGE_SIZE);
  const paginated = applications.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  const memoizedRows = useMemo(() => paginated.map((app) => (
    <TableRow key={app.id} hover sx={{ '&:hover': { bgcolor: '#f8fafc' } }}>
      <TableCell>
        <Button variant="text" size="small" onClick={() => handleViewJob(app.jobId)}
          sx={{ textTransform: 'none', p: 0, fontWeight: 600, color: '#667eea' }}>
          {app.job.title}
        </Button>
      </TableCell>
      <TableCell sx={{ fontWeight: 500 }}>{app.job.companyName}</TableCell>
      <TableCell>{new Date(app.appliedAt).toLocaleDateString()}</TableCell>
      <TableCell><ApplicationStatus status={app.status} /></TableCell>
      <TableCell>
        {(app.status === 'applied' || app.status === 'reviewed') && (
          <Button size="small" color="error" variant="outlined" onClick={() => handleWithdraw(app.id)} sx={{ borderRadius: 2 }}>
            Withdraw
          </Button>
        )}
      </TableCell>
    </TableRow>
  // eslint-disable-next-line react-hooks/exhaustive-deps
  )), [paginated]);

  return (
    <AppShell maxWidth="lg">
      <Box sx={{ mb: 4, display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', flexWrap: 'wrap', gap: 2 }}>
        <Box>
          <Typography variant="h4" sx={{ fontWeight: 800, color: '#1e293b', mb: 0.5 }}>My Applications</Typography>
          <Typography variant="body1" color="text.secondary">
            {applications.length > 0 ? `${applications.length} application${applications.length === 1 ? '' : 's'} total` : 'Track every job you have applied to'}
          </Typography>
        </Box>
      </Box>

      {error && <Alert severity="error" sx={{ mb: 3, borderRadius: 2 }}>{error}</Alert>}

      {loading ? (
        <Box sx={{ textAlign: 'center', py: 12 }}><CircularProgress size={60} /></Box>
      ) : applications.length === 0 ? (
        <Paper sx={{ p: 8, textAlign: 'center', borderRadius: 3, boxShadow: 3 }}>
          <Typography variant="h6" sx={{ fontWeight: 600, mb: 2 }}>No applications yet</Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 4 }}>
            You haven&apos;t applied to any jobs yet. Start browsing to find your dream job.
          </Typography>
          <Button variant="contained" onClick={handleBrowseJobs}
            sx={{ py: 1.5, px: 4, borderRadius: 2, background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)', '&:hover': { background: 'linear-gradient(135deg, #5568d3 0%, #653a8a 100%)' } }}>
            Browse Jobs
          </Button>
        </Paper>
      ) : (
        <>
          <Paper sx={{ borderRadius: 3, boxShadow: 3, overflow: 'hidden' }}>
            <TableContainer>
              <Table>
                <TableHead sx={{ bgcolor: '#f8fafc' }}>
                  <TableRow>
                    <TableCell sx={{ fontWeight: 700 }}>Job Title</TableCell>
                    <TableCell sx={{ fontWeight: 700 }}>Company</TableCell>
                    <TableCell sx={{ fontWeight: 700 }}>Applied Date</TableCell>
                    <TableCell sx={{ fontWeight: 700 }}>Status</TableCell>
                    <TableCell sx={{ fontWeight: 700 }}>Action</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>{memoizedRows}</TableBody>
              </Table>
            </TableContainer>
          </Paper>

          {totalPages > 1 && (
            <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', mt: 4, gap: 1 }}>
              <Pagination
                count={totalPages} page={page} onChange={handlePageChange}
                color="primary" size="large" showFirstButton showLastButton
                sx={{ '& .MuiPaginationItem-root': { borderRadius: 2 }, '& .Mui-selected': { background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)', color: 'white' } }}
              />
              <Typography variant="caption" color="text.secondary">
                Showing {(page - 1) * PAGE_SIZE + 1}–{Math.min(page * PAGE_SIZE, applications.length)} of {applications.length}
              </Typography>
            </Box>
          )}
        </>
      )}
    </AppShell>
  );
}

export default function ApplicationsPage() {
  const { user, loading: authLoading } = useAuth();
  const router = useRouter();
  const [applications, setApplications] = useState<ApplicationWithJob[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchApplicationsData = useCallback(async () => {
    if (!user) return;
    if (!user.role.toUpperCase().includes('SEEKER')) {
      setLoading(false);
      return;
    }
    fetchApplications()
      .then(setApplications)
      .catch(() => setError('Failed to load applications'))
      .finally(() => setLoading(false));
  }, [user]);

  useEffect(() => {
    if (!authLoading && !user) router.push('/login');
  }, [user, authLoading, router]);

  useEffect(() => {
    fetchApplicationsData();
  }, [fetchApplicationsData]);

  if (authLoading || !user) return null;

  if (!user.role.toUpperCase().includes('SEEKER')) {
    return (
      <AppShell>
        <Alert severity="warning">This page is for job seekers only.</Alert>
      </AppShell>
    );
  }

  const handleWithdraw = useCallback(async (applicationId: string) => {
    if (!confirm('Withdraw this application?')) return;
    try {
      await withdrawApplication(applicationId);
      setApplications((prev) => prev.filter((a) => a.id !== applicationId));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to withdraw');
    }
  }, []);

  const handleViewJob = useCallback((jobId: string) => {
    router.push(`/jobs/${jobId}`);
  }, [router]);

  const handleBrowseJobs = useCallback(() => {
    router.push('/jobs');
  }, [router]);

  const memoizedApplicationRows = useMemo(() => {
    return applications.map((app) => (
      <TableRow key={app.id} hover sx={{ '&:hover': { bgcolor: '#f8fafc' } }}>
        <TableCell>
          <Button
            variant="text"
            size="small"
            onClick={() => handleViewJob(app.jobId)}
            sx={{ textTransform: 'none', p: 0, fontWeight: 600, color: '#667eea' }}
          >
            {app.job.title}
          </Button>
        </TableCell>
        <TableCell sx={{ fontWeight: 500 }}>{app.job.companyName}</TableCell>
        <TableCell>{new Date(app.appliedAt).toLocaleDateString()}</TableCell>
        <TableCell>
          <ApplicationStatus status={app.status} />
        </TableCell>
        <TableCell>
          {(app.status === 'applied' || app.status === 'reviewed') && (
            <Button
              size="small"
              color="error"
              variant="outlined"
              onClick={() => handleWithdraw(app.id)}
              sx={{ borderRadius: 2 }}
            >
              Withdraw
            </Button>
          )}
        </TableCell>
      </TableRow>
    ));
  }, [applications, handleViewJob, handleWithdraw]);

  return (
    <AppShell maxWidth="lg">
      <Box sx={{ mb: 6 }}>
        <Typography variant="h4" sx={{ fontWeight: 800, color: '#1e293b', mb: 1 }}>
          My Applications
        </Typography>
        <Typography variant="body1" color="text.secondary">
          Track every job you have applied to
        </Typography>
      </Box>

      {error && <Alert severity="error" sx={{ mb: 3, borderRadius: 2 }}>{error}</Alert>}

      {loading ? (
        <Box sx={{ textAlign: 'center', py: 12 }}>
          <CircularProgress size={60} />
        </Box>
      ) : applications.length === 0 ? (
        <Paper sx={{ p: 8, textAlign: 'center', borderRadius: 3, boxShadow: 3 }}>
          <Typography variant="h6" sx={{ fontWeight: 600, mb: 2 }}>No applications yet</Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 4 }}>
            You haven&apos;t applied to any jobs yet. Start browsing to find your dream job.
          </Typography>
          <Button
            variant="contained"
            onClick={handleBrowseJobs}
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
            Browse Jobs
          </Button>
        </Paper>
      ) : (
        <Paper sx={{ borderRadius: 3, boxShadow: 3, overflow: 'hidden' }}>
          <TableContainer>
            <Table>
              <TableHead sx={{ bgcolor: '#f8fafc' }}>
                <TableRow>
                  <TableCell sx={{ fontWeight: 700 }}>Job Title</TableCell>
                  <TableCell sx={{ fontWeight: 700 }}>Company</TableCell>
                  <TableCell sx={{ fontWeight: 700 }}>Applied Date</TableCell>
                  <TableCell sx={{ fontWeight: 700 }}>Status</TableCell>
                  <TableCell sx={{ fontWeight: 700 }}>Action</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {memoizedApplicationRows}
              </TableBody>
            </Table>
          </TableContainer>
        </Paper>
      )}
    </AppShell>
  );
}
