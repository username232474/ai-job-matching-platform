'use client';

import { useState, useEffect, useCallback } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { useRouter } from 'next/navigation';
import {
  Box, Typography, Paper, Table, TableBody, TableCell,
  TableContainer, TableHead, TableRow, Button, Alert,
  CircularProgress, Card, CardContent, CardActions, Chip, Stack,
  useMediaQuery, useTheme,
} from '@mui/material';
import { AppShell } from '@/components/layout/AppShell';
import { ApplicationStatus } from '@/components/applications/ApplicationStatus';

interface Application {
  id: string;
  job: { id: string; title: string; company: string; location: string } | null;
  status: string;
  appliedAt: string;
  matchScore: number;
}

export default function ApplicationsPage() {
  const { user, loading: authLoading } = useAuth();
  const router = useRouter();
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('sm'));
  const [applications, setApplications] = useState<Application[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchApplicationsData = useCallback(async () => {
    if (!user) return;
    if (user.role !== 'candidate' && user.role !== 'job_seeker') { setLoading(false); return; }
    try {
      const response = await fetch('/api/applications', { credentials: 'include' });
      if (!response.ok) throw new Error('Failed to fetch applications');
      const data = await response.json();
      setApplications(data.applications || []);
    } catch { setError('Failed to load applications'); }
    finally { setLoading(false); }
  }, [user]);

  useEffect(() => {
    if (!authLoading && !user) router.push('/login');
    if (user) fetchApplicationsData();
  }, [user, authLoading, router, fetchApplicationsData]);

  const handleWithdraw = useCallback(async (applicationId: string) => {
    if (!confirm('Are you sure you want to withdraw this application?')) return;
    try {
      const response = await fetch(`/api/applications/${applicationId}`, { method: 'DELETE', credentials: 'include' });
      if (response.ok) setApplications(prev => prev.filter(app => app.id !== applicationId));
      else throw new Error('Failed to withdraw');
    } catch { setError('Failed to withdraw application'); }
  }, []);

  if (authLoading || !user) return <AppShell maxWidth="lg"><Box sx={{ textAlign: 'center', py: 8 }}><CircularProgress /></Box></AppShell>;

  if (user.role !== 'candidate' && user.role !== 'job_seeker') {
    return <AppShell maxWidth="lg"><Alert severity="warning" sx={{ mt: 4 }}>Only job seekers can view applications.</Alert></AppShell>;
  }

  return (
    <AppShell maxWidth="lg">
      <Box sx={{ mb: 4 }}>
        <Typography variant="h4" sx={{ fontWeight: 800, color: '#292524', mb: 0.5 }}>My Applications</Typography>
        <Typography variant="body1" color="text.secondary">Track every job you&apos;ve applied to</Typography>
      </Box>

      {error && <Alert severity="error" sx={{ mb: 3 }} onClose={() => setError('')}>{error}</Alert>}

      {loading ? (
        <Box sx={{ textAlign: 'center', py: 8 }}><CircularProgress /></Box>
      ) : applications.length === 0 ? (
        <Paper sx={{ p: { xs: 3, sm: 6 }, textAlign: 'center', borderRadius: 3 }}>
          <Typography variant="h6" color="text.secondary" gutterBottom>No applications yet</Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>Start your job search today!</Typography>
          <Button variant="contained" onClick={() => router.push('/jobs')}
            sx={{ py: 1.5, px: 4, borderRadius: 2, background: 'linear-gradient(135deg, #1B4FDB 0%, #2563EB 100%)' }}>
            Browse Jobs
          </Button>
        </Paper>
      ) : isMobile ? (
        /* ── Mobile: card list ── */
        <Stack spacing={2}>
          {applications.map((app) => (
            <Card key={app.id} variant="outlined" sx={{ borderRadius: 2 }}>
              <CardContent sx={{ pb: 1 }}>
                <Typography variant="subtitle1" sx={{ fontWeight: 700, mb: 0.5 }}>
                  {app.job?.title ?? 'Unknown Job'}
                </Typography>
                <Typography variant="body2" color="text.secondary">{app.job?.company ?? '—'}</Typography>
                <Box sx={{ mt: 1, display: 'flex', gap: 1, flexWrap: 'wrap', alignItems: 'center' }}>
                  <ApplicationStatus status={app.status as any} />
                  {app.matchScore > 0 && (
                    <Chip label={`${app.matchScore}% match`} size="small" color="primary" variant="outlined" />
                  )}
                </Box>
                <Typography variant="caption" color="text.secondary" sx={{ mt: 0.5, display: 'block' }}>
                  Applied {new Date(app.appliedAt).toLocaleDateString()}
                </Typography>
              </CardContent>
              <CardActions sx={{ pt: 0 }}>
                <Button size="small" onClick={() => app.job && router.push(`/jobs/${app.job.id}`)}>View Job</Button>
                {app.status !== 'rejected' && app.status !== 'hired' && (
                  <Button size="small" color="error" onClick={() => handleWithdraw(app.id)}>Withdraw</Button>
                )}
              </CardActions>
            </Card>
          ))}
        </Stack>
      ) : (
        /* ── Desktop: table ── */
        <Paper sx={{ borderRadius: 3, overflow: 'hidden', boxShadow: 3 }}>
          <TableContainer>
            <Table>
              <TableHead sx={{ bgcolor: '#FAFAF9' }}>
                <TableRow>
                  <TableCell sx={{ fontWeight: 700 }}>Job Title</TableCell>
                  <TableCell sx={{ fontWeight: 700 }}>Company</TableCell>
                  <TableCell sx={{ fontWeight: 700 }}>Applied Date</TableCell>
                  <TableCell sx={{ fontWeight: 700 }}>Status</TableCell>
                  <TableCell sx={{ fontWeight: 700 }}>Action</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {applications.map((app) => (
                  <TableRow key={app.id} hover>
                    <TableCell>
                      <Button variant="text" size="small" onClick={() => app.job && router.push(`/jobs/${app.job.id}`)}
                        sx={{ textTransform: 'none', fontWeight: 600 }}>
                        {app.job?.title ?? 'Unknown Job'}
                      </Button>
                    </TableCell>
                    <TableCell>{app.job?.company ?? '—'}</TableCell>
                    <TableCell>{new Date(app.appliedAt).toLocaleDateString()}</TableCell>
                    <TableCell><ApplicationStatus status={app.status as any} /></TableCell>
                    <TableCell>
                      {app.status !== 'rejected' && app.status !== 'hired' && (
                        <Button size="small" color="error" variant="outlined" onClick={() => handleWithdraw(app.id)}>Withdraw</Button>
                      )}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
        </Paper>
      )}
    </AppShell>
  );
}
