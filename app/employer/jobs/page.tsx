'use client';

import { useState, useEffect } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { useRouter } from 'next/navigation';
import { Container, Box, Typography, Button, Paper, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, Chip, IconButton, Alert, CircularProgress } from '@mui/material';
import AddIcon from '@mui/icons-material/Add';
import ClientDate from '@/components/ClientDate';
import EditIcon from '@mui/icons-material/Edit';
import DeleteIcon from '@mui/icons-material/Delete';
import VisibilityIcon from '@mui/icons-material/Visibility';

export default function EmployerJobsPage() {
  const { user, loading: authLoading } = useAuth();
  const router = useRouter();
  const [jobs, setJobs] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!authLoading && !user) router.push('/login');
    if (user && user.role !== 'employer') router.push('/dashboard');
    if (user) fetchJobs();
  }, [user, authLoading]);

  const fetchJobs = async () => {
    const res = await fetch('/api/jobs/my');
    const data = await res.json();
    setJobs(data.jobs || []);
    setLoading(false);
  };

  const handleDelete = async (id: number) => {
    if (confirm('Delete this job?')) {
      await fetch(`/api/jobs/${id}`, { method: 'DELETE' });
      fetchJobs();
    }
  };

  if (loading || authLoading) return <CircularProgress />;

  return (
    <Container sx={{ py: 4 }}>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 3 }}>
        <Typography variant="h4" sx={{ fontWeight: 800 }}>My Jobs</Typography>
        <Button variant="contained" startIcon={<AddIcon />} onClick={() => router.push('/jobs/create')}>Post Job</Button>
      </Box>

      {jobs.length === 0 ? (
        <Paper sx={{ p: 6, textAlign: 'center' }}>
          <Typography>No jobs posted yet</Typography>
          <Button variant="contained" onClick={() => router.push('/jobs/create')} sx={{ mt: 2 }}>Post Your First Job</Button>
        </Paper>
      ) : (
        <TableContainer component={Paper}>
          <Table>
            <TableHead>
              <TableRow>
                <TableCell>Title</TableCell><TableCell>Location</TableCell><TableCell>Type</TableCell><TableCell>Status</TableCell><TableCell>Posted</TableCell><TableCell align="center">Actions</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {jobs.map((job: any) => (
                <TableRow key={job.id}>
                  <TableCell><Typography variant="subtitle2" sx={{ fontWeight: 600 }}>{job.title}</Typography></TableCell>
                  <TableCell>{job.location || 'Remote'}</TableCell>
                  <TableCell><Chip label={job.job_type} size="small" /></TableCell>
                  <TableCell><Chip label={job.is_active ? 'Active' : 'Paused'} color={job.is_active ? 'success' : 'default'} size="small" /></TableCell>
                  <TableCell><ClientDate iso={job.created_at} format="date" /></TableCell>
                  <TableCell align="center">
                    <IconButton size="small" onClick={() => router.push(`/jobs/${job.id}`)}><VisibilityIcon /></IconButton>
                    <IconButton size="small" onClick={() => router.push(`/jobs/${job.id}/edit`)}><EditIcon /></IconButton>
                    <IconButton size="small" onClick={() => handleDelete(job.id)} color="error"><DeleteIcon /></IconButton>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      )}
    </Container>
  );
}
