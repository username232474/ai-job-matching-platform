'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  Typography,
  Paper,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Button,
  Chip,
  Alert,
  CircularProgress,
  Box,
  IconButton,
  Tooltip,
} from '@mui/material';
import PeopleIcon from '@mui/icons-material/People';
import EditIcon from '@mui/icons-material/Edit';
import PauseIcon from '@mui/icons-material/Pause';
import PlayArrowIcon from '@mui/icons-material/PlayArrow';
import DeleteIcon from '@mui/icons-material/Delete';
import { useAuth } from '@/contexts/AuthContext';
import { AppShell } from '@/components/layout/AppShell';
import { fetchMyJobs, type EmployerJobSummary } from '@/lib/api/jobs';
import { setJobActive, deleteJob } from '@/lib/api/jobs';

export default function EmployerJobsPage() {
  const { user, loading: authLoading } = useAuth();
  const router = useRouter();
  const [jobs, setJobs] = useState<EmployerJobSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [updatingId, setUpdatingId] = useState<string | null>(null);

  const load = async () => {
    setLoading(true);
    setError('');
    try {
      const { jobs: list } = await fetchMyJobs();
      setJobs(list);
    } catch {
      setError('Failed to load your jobs');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!authLoading && !user) router.push('/login');
  }, [user, authLoading, router]);

  useEffect(() => {
    if (
      user &&
      (user.role.toUpperCase().includes('EMPLOYER') ||
        user.role.toUpperCase().includes('ADMIN'))
    ) {
      load();
    }
  }, [user]);

  if (authLoading || !user) return null;

  if (
    !user.role.toUpperCase().includes('EMPLOYER') &&
    !user.role.toUpperCase().includes('ADMIN')
  ) {
    return (
      <AppShell>
        <Alert severity="warning">This page is for employers only.</Alert>
      </AppShell>
    );
  }

  const toggleActive = async (job: EmployerJobSummary) => {
    setUpdatingId(job.jobId);
    try {
      await setJobActive(job.jobId, !job.isActive);
      setJobs((prev) =>
        prev.map((j) =>
          j.jobId === job.jobId ? { ...j, isActive: !j.isActive } : j
        )
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update job');
    } finally {
      setUpdatingId(null);
    }
  };

  const handleDelete = async (job: EmployerJobSummary) => {
    if (
      !confirm(
        `Delete "${job.title}"? This removes all applications for this job.`
      )
    ) {
      return;
    }
    setUpdatingId(job.jobId);
    try {
      await deleteJob(job.jobId);
      setJobs((prev) => prev.filter((j) => j.jobId !== job.jobId));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to delete job');
    } finally {
      setUpdatingId(null);
    }
  };

  return (
    <AppShell maxWidth="xl">
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
        <Box>
          <Typography variant="h4" gutterBottom>
            My job listings
          </Typography>
          <Typography variant="body2" color="text.secondary">
            Edit, pause, or review applicants for each posting.
          </Typography>
        </Box>
        <Button variant="contained" onClick={() => router.push('/jobs/create')}>
          Post new job
        </Button>
      </Box>

      {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}

      {loading ? (
        <Box sx={{ textAlign: 'center', py: 8 }}>
          <CircularProgress />
        </Box>
      ) : jobs.length === 0 ? (
        <Alert severity="info">
          You have not posted any jobs yet.{' '}
          <Button size="small" onClick={() => router.push('/jobs/create')}>
            Create your first job
          </Button>
        </Alert>
      ) : (
        <TableContainer component={Paper}>
          <Table>
            <TableHead>
              <TableRow>
                <TableCell>Title</TableCell>
                <TableCell>Status</TableCell>
                <TableCell align="center">Applicants</TableCell>
                <TableCell align="center">New</TableCell>
                <TableCell align="right">Actions</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {jobs.map((job) => (
                <TableRow key={job.jobId} hover>
                  <TableCell>
                    <Typography variant="subtitle2">{job.title}</Typography>
                    <Typography variant="caption" color="text.secondary">
                      {job.companyName}
                    </Typography>
                  </TableCell>
                  <TableCell>
                    <Chip
                      label={job.isActive ? 'Active' : 'Paused'}
                      color={job.isActive ? 'success' : 'default'}
                      size="small"
                    />
                  </TableCell>
                  <TableCell align="center">{job.applicantCount}</TableCell>
                  <TableCell align="center">
                    {job.newCount > 0 ? (
                      <Chip label={job.newCount} size="small" color="primary" />
                    ) : (
                      '—'
                    )}
                  </TableCell>
                  <TableCell align="right">
                    <Tooltip title="View applicants">
                      <IconButton
                        size="small"
                        onClick={() => router.push(`/employer/applications/${job.jobId}`)}
                      >
                        <PeopleIcon />
                      </IconButton>
                    </Tooltip>
                    <Tooltip title="Edit job">
                      <IconButton
                        size="small"
                        onClick={() => router.push(`/employer/jobs/${job.jobId}/edit`)}
                      >
                        <EditIcon />
                      </IconButton>
                    </Tooltip>
                    <Tooltip title="Delete job">
                      <IconButton
                        size="small"
                        color="error"
                        disabled={updatingId === job.jobId}
                        onClick={() => handleDelete(job)}
                      >
                        <DeleteIcon />
                      </IconButton>
                    </Tooltip>
                    <Tooltip title={job.isActive ? 'Pause listing' : 'Activate listing'}>
                      <IconButton
                        size="small"
                        disabled={updatingId === job.jobId}
                        onClick={() => toggleActive(job)}
                      >
                        {job.isActive ? <PauseIcon /> : <PlayArrowIcon />}
                      </IconButton>
                    </Tooltip>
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
