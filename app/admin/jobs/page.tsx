'use client';

import { useEffect, useState, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import {
  Box, Typography, Paper, Table, TableBody, TableCell, TableContainer,
  TableHead, TableRow, Chip, IconButton, Button, TextField,
  CircularProgress, Alert, Tooltip, Dialog, DialogTitle,
  DialogContent, DialogActions, Select, MenuItem, FormControl, InputLabel,
} from '@mui/material';
import { CheckCircle, Cancel, Delete, Search, Add } from '@mui/icons-material';
import { AppShell } from '@/components/layout/AppShell';
import { useAuth } from '@/contexts/AuthContext';

interface JobRow {
  id: string; title: string; companyName: string; location: string;
  jobType: string; isActive: boolean; createdAt: string;
  applicationCount: number; employerEmail: string;
}

interface CreateJobForm {
  title: string;
  description: string;
  location: string;
  jobType: string;
  experienceLevel: string;
  companyName: string;
}

export default function AdminJobsPage() {
  const { user, loading: authLoading } = useAuth();
  const router = useRouter();

  const [jobs, setJobs] = useState<JobRow[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [activeFilter, setActiveFilter] = useState('');
  const [deleteJobId, setDeleteJobId] = useState<string | null>(null);

  // Create job dialog state
  const [createOpen, setCreateOpen] = useState(false);
  const [createLoading, setCreateLoading] = useState(false);
  const [createError, setCreateError] = useState('');
  const [createForm, setCreateForm] = useState<CreateJobForm>({
    title: '', description: '', location: '', jobType: 'full-time', experienceLevel: 'mid', companyName: '',
  });

  const fetchJobs = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({
        page: String(page), limit: '20',
        ...(search && { search }),
        ...(activeFilter !== '' && { isActive: activeFilter }),
      });
      const res = await fetch(`/api/admin/jobs?${params}`, { credentials: 'include' });
      if (!res.ok) throw new Error('Failed to load jobs');
      const data = await res.json();
      setJobs(data.jobs);
      setTotal(data.total);
    } catch {
      setError('Failed to load jobs');
    } finally {
      setLoading(false);
    }
  }, [page, search, activeFilter]);

  useEffect(() => {
    if (!authLoading && !user) router.push('/login');
    if (!authLoading && user && user.role !== 'admin') router.push('/dashboard');
    if (user?.role === 'admin') fetchJobs();
  }, [user, authLoading, fetchJobs, router]);

  async function handleAction(jobId: string, action: string) {
    await fetch('/api/admin/jobs', {
      method: 'PATCH', credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ jobId, action }),
    });
    fetchJobs();
  }

  async function handleDelete() {
    if (!deleteJobId) return;
    await fetch(`/api/admin/jobs?jobId=${deleteJobId}`, { method: 'DELETE', credentials: 'include' });
    setDeleteJobId(null);
    fetchJobs();
  }

  async function handleCreateJob() {
    if (!createForm.title.trim()) {
      setCreateError('Title is required');
      return;
    }
    setCreateLoading(true);
    setCreateError('');
    try {
      const res = await fetch('/api/admin/jobs', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(createForm),
      });
      const data = await res.json();
      if (!res.ok) {
        setCreateError(data.error ?? 'Failed to create job');
        return;
      }
      setCreateOpen(false);
      setCreateForm({ title: '', description: '', location: '', jobType: 'full-time', experienceLevel: 'mid', companyName: '' });
      fetchJobs();
    } catch {
      setCreateError('Network error — please try again');
    } finally {
      setCreateLoading(false);
    }
  }

  if (authLoading) return null;

  return (
    <AppShell maxWidth="xl">
      <Box sx={{ mb: 3, display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
        <Box>
          <Typography variant="h4" sx={{ fontWeight: 800 }}>Job Moderation</Typography>
          <Typography color="text.secondary">{total} total job listings</Typography>
        </Box>
        <Button
          variant="contained"
          startIcon={<Add />}
          onClick={() => setCreateOpen(true)}
          sx={{ fontWeight: 700 }}
        >
          Create Job
        </Button>
      </Box>

      {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}

      <Paper sx={{ p: 2, mb: 3, display: 'flex', gap: 2, flexWrap: 'wrap', borderRadius: 3 }}>
        <TextField size="small" placeholder="Search title or company" value={search}
          onChange={(e) => { setSearch(e.target.value); setPage(1); }}
          slotProps={{ input: { startAdornment: <Search sx={{ mr: 1, color: 'text.secondary' }} /> } }}
          sx={{ minWidth: 240 }} />
        <FormControl size="small" sx={{ minWidth: 140 }}>
          <InputLabel>Status</InputLabel>
          <Select value={activeFilter} label="Status" onChange={(e) => { setActiveFilter(e.target.value); setPage(1); }}>
            <MenuItem value="">All</MenuItem>
            <MenuItem value="true">Active</MenuItem>
            <MenuItem value="false">Inactive</MenuItem>
          </Select>
        </FormControl>
      </Paper>

      <Paper sx={{ borderRadius: 3 }}>
        {loading ? (
          <Box sx={{ display: 'flex', justifyContent: 'center', py: 6 }}><CircularProgress /></Box>
        ) : (
          <TableContainer sx={{ overflowX: "auto" }}>
            <Table>
              <TableHead>
                <TableRow>
                  <TableCell>Job Title</TableCell>
                  <TableCell>Company</TableCell>
                  <TableCell>Type</TableCell>
                  <TableCell>Status</TableCell>
                  <TableCell>Applications</TableCell>
                  <TableCell>Posted</TableCell>
                  <TableCell align="right">Actions</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {jobs.map((job) => (
                  <TableRow key={job.id} hover>
                    <TableCell>
                      <Typography sx={{ fontWeight: 600 }}>{job.title}</Typography>
                      <Typography variant="caption" color="text.secondary">{job.location}</Typography>
                    </TableCell>
                    <TableCell>
                      <Typography>{job.companyName}</Typography>
                      <Typography variant="caption" color="text.secondary">{job.employerEmail}</Typography>
                    </TableCell>
                    <TableCell><Chip size="small" label={job.jobType ?? 'N/A'} /></TableCell>
                    <TableCell>
                      <Chip size="small" label={job.isActive ? 'Active' : 'Inactive'}
                        color={job.isActive ? 'success' : 'default'} />
                    </TableCell>
                    <TableCell>{job.applicationCount}</TableCell>
                    <TableCell>{new Date(job.createdAt).toLocaleDateString()}</TableCell>
                    <TableCell align="right">
                      <Tooltip title={job.isActive ? 'Deactivate listing' : 'Activate listing'}>
                        <IconButton size="small"
                          onClick={() => handleAction(job.id, job.isActive ? 'deactivate' : 'activate')}
                          color={job.isActive ? 'warning' : 'success'}>
                          {job.isActive ? <Cancel fontSize="small" /> : <CheckCircle fontSize="small" />}
                        </IconButton>
                      </Tooltip>
                      <Tooltip title="Delete permanently">
                        <IconButton size="small" color="error" onClick={() => setDeleteJobId(job.id)}>
                          <Delete fontSize="small" />
                        </IconButton>
                      </Tooltip>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
        )}
        <Box sx={{ p: 2, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <Typography variant="body2" color="text.secondary">
            Showing {(page - 1) * 20 + 1}–{Math.min(page * 20, total)} of {total}
          </Typography>
          <Box sx={{ display: 'flex', gap: 1 }}>
            <Button size="small" disabled={page === 1} onClick={() => setPage((p) => p - 1)}>Prev</Button>
            <Button size="small" disabled={page * 20 >= total} onClick={() => setPage((p) => p + 1)}>Next</Button>
          </Box>
        </Box>
      </Paper>

      {/* Delete confirmation dialog */}
      <Dialog open={!!deleteJobId} onClose={() => setDeleteJobId(null)}>
        <DialogTitle>Permanently Delete Job?</DialogTitle>
        <DialogContent>
          <Alert severity="error">
            This will permanently delete the job listing and all associated applications. This cannot be undone.
          </Alert>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setDeleteJobId(null)}>Cancel</Button>
          <Button color="error" variant="contained" onClick={handleDelete}>Delete Permanently</Button>
        </DialogActions>
      </Dialog>

      {/* Create job dialog */}
      <Dialog open={createOpen} onClose={() => { setCreateOpen(false); setCreateError(''); }} maxWidth="sm" fullWidth>
        <DialogTitle>Create New Job Listing</DialogTitle>
        <DialogContent sx={{ display: 'flex', flexDirection: 'column', gap: 2, pt: 2 }}>
          {createError && <Alert severity="error">{createError}</Alert>}
          <TextField
            label="Job Title *"
            value={createForm.title}
            onChange={(e) => setCreateForm((f) => ({ ...f, title: e.target.value }))}
            fullWidth
            autoFocus
          />
          <TextField
            label="Company Name *"
            value={createForm.companyName}
            onChange={(e) => setCreateForm((f) => ({ ...f, companyName: e.target.value }))}
            fullWidth
            placeholder="The hiring company name"
          />
          <TextField
            label="Description"
            value={createForm.description}
            onChange={(e) => setCreateForm((f) => ({ ...f, description: e.target.value }))}
            fullWidth
            multiline
            rows={4}
          />
          <TextField
            label="Location"
            value={createForm.location}
            onChange={(e) => setCreateForm((f) => ({ ...f, location: e.target.value }))}
            fullWidth
          />
          <FormControl fullWidth>
            <InputLabel>Job Type</InputLabel>
            <Select
              value={createForm.jobType}
              label="Job Type"
              onChange={(e) => setCreateForm((f) => ({ ...f, jobType: e.target.value }))}
            >
              <MenuItem value="full-time">Full-time</MenuItem>
              <MenuItem value="part-time">Part-time</MenuItem>
              <MenuItem value="contract">Contract</MenuItem>
              <MenuItem value="internship">Internship</MenuItem>
              <MenuItem value="remote">Remote</MenuItem>
            </Select>
          </FormControl>
          <FormControl fullWidth>
            <InputLabel>Experience Level</InputLabel>
            <Select
              value={createForm.experienceLevel}
              label="Experience Level"
              onChange={(e) => setCreateForm((f) => ({ ...f, experienceLevel: e.target.value }))}
            >
              <MenuItem value="entry">Entry</MenuItem>
              <MenuItem value="junior">Junior</MenuItem>
              <MenuItem value="mid">Mid</MenuItem>
              <MenuItem value="senior">Senior</MenuItem>
              <MenuItem value="lead">Lead</MenuItem>
            </Select>
          </FormControl>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button onClick={() => { setCreateOpen(false); setCreateError(''); }}>Cancel</Button>
          <Button
            variant="contained"
            onClick={handleCreateJob}
            disabled={createLoading}
          >
            {createLoading ? 'Creating…' : 'Create Job'}
          </Button>
        </DialogActions>
      </Dialog>
    </AppShell>
  );
}
