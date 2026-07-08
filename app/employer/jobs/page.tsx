'use client';

import { useState, useEffect, useCallback } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { useRouter } from 'next/navigation';
import {
  Box, Typography, Button, Paper, Table, TableBody, TableCell,
  TableContainer, TableHead, TableRow, Chip, IconButton, CircularProgress,
  Card, CardContent, CardActions, Stack, useMediaQuery, useTheme,
} from '@mui/material';
import AddIcon from '@mui/icons-material/Add';
import EditIcon from '@mui/icons-material/Edit';
import DeleteIcon from '@mui/icons-material/Delete';
import VisibilityIcon from '@mui/icons-material/Visibility';
import ClientDate from '@/components/ClientDate';

export default function EmployerJobsPage() {
  const { user, loading: authLoading } = useAuth();
  const router = useRouter();
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('sm'));
  const [jobs, setJobs] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchJobs = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/jobs/my', { credentials: 'include' });
      const data = await res.json();
      setJobs(data.jobs || []);
    } finally { setLoading(false); }
  }, []);

  useEffect(() => {
    if (!authLoading && !user) { router.push('/login'); return; }
    if (!authLoading && user && user.role !== 'employer' && user.role !== 'admin') { router.push('/dashboard'); return; }
    if (user) fetchJobs();
  }, [user, authLoading, router, fetchJobs]);

  const handleDelete = useCallback(async (id: string) => {
    if (!confirm('Delete this job?')) return;
    const res = await fetch(`/api/jobs/${id}`, { method: 'DELETE', credentials: 'include' });
    if (!res.ok) { const d = await res.json().catch(() => ({})); alert(d.error ?? 'Failed to delete job'); }
    fetchJobs();
  }, [fetchJobs]);

  if (authLoading || loading) return <Box sx={{ display: 'flex', justifyContent: 'center', py: 8 }}><CircularProgress /></Box>;
  if (!user) return null;

  return (
    <Box>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', mb: 3, gap: 2, flexWrap: 'wrap' }}>
        <Box>
          <Typography variant="h4" sx={{ fontWeight: 800 }}>My Jobs</Typography>
          <Typography variant="body2" color="text.secondary">Manage your job postings and view applicants.</Typography>
        </Box>
        <Button variant="contained" startIcon={<AddIcon />} onClick={() => router.push('/jobs/create')} sx={{ flexShrink: 0 }}>
          Post Job
        </Button>
      </Box>

      {jobs.length === 0 ? (
        <Paper sx={{ p: 6, textAlign: 'center', borderRadius: 3 }}>
          <Typography color="text.secondary" sx={{ mb: 2 }}>No jobs posted yet.</Typography>
          <Button variant="contained" onClick={() => router.push('/jobs/create')}>Post Your First Job</Button>
        </Paper>
      ) : isMobile ? (
        /* ── Mobile: cards ── */
        <Stack spacing={2}>
          {jobs.map((job: any) => (
            <Card key={job.id} variant="outlined" sx={{ borderRadius: 2 }}>
              <CardContent sx={{ pb: 1 }}>
                <Typography variant="subtitle1" sx={{ fontWeight: 700 }}>{job.title}</Typography>
                <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
                  {job.location || 'Remote'}
                </Typography>
                <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
                  <Chip label={job.jobType || job.job_type || 'Full-time'} size="small" />
                  <Chip
                    label={(job.isActive ?? job.is_active) ? 'Active' : 'Paused'}
                    color={(job.isActive ?? job.is_active) ? 'success' : 'default'}
                    size="small"
                  />
                </Box>
                <Typography variant="caption" color="text.secondary" sx={{ mt: 0.5, display: 'block' }}>
                  Posted: <ClientDate iso={job.createdAt ? String(job.createdAt) : job.created_at ? String(job.created_at) : null} format="date" />
                </Typography>
              </CardContent>
              <CardActions sx={{ pt: 0, flexWrap: 'wrap', gap: 0.5 }}>
                <Button size="small" startIcon={<VisibilityIcon />} onClick={() => router.push(`/jobs/${job.id}`)}>View</Button>
                <Button size="small" startIcon={<EditIcon />} onClick={() => router.push(`/jobs/${job.id}/edit`)}>Edit</Button>
                <Button size="small" color="error" startIcon={<DeleteIcon />} onClick={() => handleDelete(job.id)}>Delete</Button>
              </CardActions>
            </Card>
          ))}
        </Stack>
      ) : (
        /* ── Desktop: table ── */
        <TableContainer component={Paper} sx={{ borderRadius: 3 }}>
          <Table>
            <TableHead sx={{ bgcolor: '#FAFAF9' }}>
              <TableRow>
                <TableCell sx={{ fontWeight: 700 }}>Title</TableCell>
                <TableCell sx={{ fontWeight: 700 }}>Location</TableCell>
                <TableCell sx={{ fontWeight: 700 }}>Type</TableCell>
                <TableCell sx={{ fontWeight: 700 }}>Status</TableCell>
                <TableCell sx={{ fontWeight: 700 }}>Posted</TableCell>
                <TableCell align="center" sx={{ fontWeight: 700 }}>Actions</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {jobs.map((job: any) => (
                <TableRow key={job.id} hover>
                  <TableCell><Typography variant="subtitle2" sx={{ fontWeight: 600 }}>{job.title}</Typography></TableCell>
                  <TableCell>{job.location || 'Remote'}</TableCell>
                  <TableCell><Chip label={job.jobType || job.job_type} size="small" /></TableCell>
                  <TableCell>
                    <Chip label={(job.isActive ?? job.is_active) ? 'Active' : 'Paused'}
                      color={(job.isActive ?? job.is_active) ? 'success' : 'default'} size="small" />
                  </TableCell>
                  <TableCell>
                    <ClientDate iso={job.createdAt ? String(job.createdAt) : job.created_at ? String(job.created_at) : null} format="date" />
                  </TableCell>
                  <TableCell align="center">
                    <IconButton size="small" onClick={() => router.push(`/jobs/${job.id}`)} title="View"><VisibilityIcon fontSize="small" /></IconButton>
                    <IconButton size="small" onClick={() => router.push(`/jobs/${job.id}/edit`)} title="Edit"><EditIcon fontSize="small" /></IconButton>
                    <IconButton size="small" color="error" onClick={() => handleDelete(job.id)} title="Delete"><DeleteIcon fontSize="small" /></IconButton>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      )}
    </Box>
  );
}
