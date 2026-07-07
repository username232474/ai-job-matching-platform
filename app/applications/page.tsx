'use client';

import { useState, useEffect, useCallback, useMemo } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { useRouter } from 'next/navigation';
import {
  Box,
  Typography,
  Paper,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Button,
  Alert,
  CircularProgress,
} from '@mui/material';
import { AppShell } from '@/components/layout/AppShell';
import { ApplicationStatus } from '@/components/applications/ApplicationStatus';

interface Application {
  id: string;
  job: {
    id: string;
    title: string;
    company: string;
    location: string;
  } | null;
  status: string;
  appliedAt: string;
  matchScore: number;
}

export default function ApplicationsPage() {
  const { user, loading: authLoading } = useAuth();
  const router = useRouter();
  const [applications, setApplications] = useState<Application[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchApplicationsData = useCallback(async () => {
    if (!user) return;
    
    if (user.role !== 'candidate' && user.role !== 'job_seeker') {
      setLoading(false);
      return;
    }
    
    try {
      const response = await fetch('/api/applications');
      if (!response.ok) throw new Error('Failed to fetch applications');
      const data = await response.json();
      setApplications(data.applications || []);
    } catch {
      setError('Failed to load applications');
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    if (!authLoading && !user) {
      router.push('/login');
    }
    if (user) {
      fetchApplicationsData();
    }
  }, [user, authLoading, router, fetchApplicationsData]);

  const handleWithdraw = useCallback(async (applicationId: string) => {
    if (!confirm('Are you sure you want to withdraw this application?')) return;
    
    try {
      const response = await fetch(`/api/applications/${applicationId}`, {
        method: 'DELETE',
      });
      if (response.ok) {
        setApplications(prev => prev.filter(app => app.id !== applicationId));
      } else {
        throw new Error('Failed to withdraw');
      }
    } catch {
      setError('Failed to withdraw application');
    }
  }, []);

  const handleViewJob = useCallback((jobId: string) => {
    router.push(`/jobs/${jobId}`);
  }, [router]);

  const handleBrowseJobs = useCallback(() => {
    router.push('/jobs');
  }, [router]);

  const memoizedApplications = useMemo(() => {
    if (!applications.length) return null;
    
    return applications.map((app) => (
      <TableRow key={app.id} hover>
        <TableCell>
          <Button
            variant="text"
            size="small"
            onClick={() => app.job && handleViewJob(app.job.id)}
            sx={{ textTransform: 'none', fontWeight: 600 }}
          >
            {app.job?.title ?? 'Unknown Job'}
          </Button>
        </TableCell>
        <TableCell sx={{ minWidth: 150 }}>{app.job?.company ?? '—'}</TableCell>
        <TableCell>{new Date(app.appliedAt).toLocaleDateString()}</TableCell>
        <TableCell>
          <ApplicationStatus status={app.status as any} />
        </TableCell>
        <TableCell>
          {app.status !== 'rejected' && app.status !== 'hired' && (
            <Button
              size="small"
              color="error"
              variant="outlined"
              onClick={() => handleWithdraw(app.id)}
              sx={{ borderColor: '#ef4444', color: '#ef4444' }}
            >
              Withdraw
            </Button>
          )}
        </TableCell>
      </TableRow>
    ));
  }, [applications, handleViewJob, handleWithdraw]);

  if (authLoading || !user) {
    return (
      <AppShell maxWidth="lg">
        <Box sx={{ textAlign: 'center', py: 8 }}>
          <CircularProgress />
        </Box>
      </AppShell>
    );
  }

  if (user.role !== 'candidate' && user.role !== 'job_seeker') {
    return (
      <AppShell maxWidth="lg">
        <Alert severity="warning" sx={{ mt: 4 }}>
          Only job seekers can view applications.
        </Alert>
      </AppShell>
    );
  }

  return (
    <AppShell maxWidth="lg">
      <Box sx={{ mb: 6 }}>
        <Typography variant="h4" sx={{ fontWeight: 800, color: '#1e293b', mb: 1 }}>
          My Applications
        </Typography>
        <Typography variant="body1" color="text.secondary">
          Track every job you&apos;ve applied to and their current status
        </Typography>
      </Box>

      {error && (
        <Alert severity="error" sx={{ mb: 3 }} onClose={() => setError('')}>
          {error}
        </Alert>
      )}

      {loading ? (
        <Box sx={{ textAlign: 'center', py: 8 }}>
          <CircularProgress />
        </Box>
      ) : applications.length === 0 ? (
        <Paper sx={{ p: 6, textAlign: 'center', borderRadius: 3 }}>
          <Typography variant="h6" color="text.secondary" gutterBottom>
            No applications yet
          </Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
            You haven&apos;t applied to any jobs yet. Start your job search today!
          </Typography>
          <Button
            variant="contained"
            onClick={handleBrowseJobs}
            sx={{
              py: 1.5,
              px: 4,
              borderRadius: 2,
              background: 'linear-gradient(135deg, #0369a1 0%, #0284c7 100%)',
            }}
          >
            Browse Jobs
          </Button>
        </Paper>
      ) : (
        <Paper sx={{ borderRadius: 3, overflow: 'hidden', boxShadow: 3 }}>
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
                {memoizedApplications}
              </TableBody>
            </Table>
          </TableContainer>
        </Paper>
      )}
    </AppShell>
  );
}