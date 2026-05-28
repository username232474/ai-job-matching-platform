'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  Typography,
  Box,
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
import { useAuth } from '@/contexts/AuthContext';
import { AppShell } from '@/components/layout/AppShell';
import { ApplicationStatus } from '@/components/applications/ApplicationStatus';
import { fetchApplications, withdrawApplication } from '@/lib/api/applications';
import type { ApplicationWithJob } from '@/lib/types/jobs';

export default function ApplicationsPage() {
  const { user, loading: authLoading } = useAuth();
  const router = useRouter();
  const [applications, setApplications] = useState<ApplicationWithJob[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!authLoading && !user) router.push('/login');
  }, [user, authLoading, router]);

  useEffect(() => {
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

  if (authLoading || !user) return null;

  if (!user.role.toUpperCase().includes('SEEKER')) {
    return (
      <AppShell>
        <Alert severity="warning">This page is for job seekers only.</Alert>
      </AppShell>
    );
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

  return (
    <AppShell maxWidth="lg">
      <Typography variant="h4" gutterBottom>
        My Applications
      </Typography>
      <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
        Track every job you have applied to.
      </Typography>

      {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}

      {loading ? (
        <Box sx={{ textAlign: 'center', py: 8 }}>
          <CircularProgress />
        </Box>
      ) : applications.length === 0 ? (
        <Alert severity="info">
          You haven&apos;t applied to any jobs yet.{' '}
          <Button size="small" onClick={() => router.push('/jobs')}>
            Browse jobs
          </Button>
        </Alert>
      ) : (
        <TableContainer component={Paper}>
          <Table>
            <TableHead>
              <TableRow>
                <TableCell>Job Title</TableCell>
                <TableCell>Company</TableCell>
                <TableCell>Applied Date</TableCell>
                <TableCell>Status</TableCell>
                <TableCell>Action</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {applications.map((app) => (
                <TableRow key={app.id} hover>
                  <TableCell>
                    <Button
                      variant="text"
                      size="small"
                      onClick={() => router.push(`/jobs/${app.jobId}`)}
                      sx={{ textTransform: 'none', p: 0 }}
                    >
                      {app.job.title}
                    </Button>
                  </TableCell>
                  <TableCell>{app.job.companyName}</TableCell>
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
                      >
                        Withdraw
                      </Button>
                    )}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      )}
    </AppShell>
  );
}
