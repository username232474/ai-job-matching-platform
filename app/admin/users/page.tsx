'use client';

import { useEffect, useState, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import {
  Box, Typography, Paper, Table, TableBody, TableCell, TableContainer,
  TableHead, TableRow, Chip, IconButton, Button, TextField, Select,
  MenuItem, Dialog, DialogTitle, DialogContent, DialogActions,
  CircularProgress, Alert, Tooltip, FormControl, InputLabel,
} from '@mui/material';
import {
  CheckCircle, Cancel, Delete, PersonAdd, Search,
} from '@mui/icons-material';
import { AppShell } from '@/components/layout/AppShell';
import { useAuth } from '@/contexts/AuthContext';

interface User {
  id: string; email: string; name: string; role: string;
  isActive: boolean; emailVerified: boolean; createdAt: string;
  companyName?: string; profileComplete?: number;
}

export default function AdminUsersPage() {
  const { user, loading: authLoading } = useAuth();
  const router = useRouter();

  const [users, setUsers] = useState<User[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('');
  const [activeFilter, setActiveFilter] = useState('');

  // Create employer dialog
  const [createOpen, setCreateOpen] = useState(false);
  const [createForm, setCreateForm] = useState({ email: '', name: '', companyName: '', tempPassword: '' });
  const [createLoading, setCreateLoading] = useState(false);
  const [createError, setCreateError] = useState('');

  // Delete confirmation
  const [deleteUserId, setDeleteUserId] = useState<string | null>(null);

  const fetchUsers = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({
        page: String(page),
        limit: '20',
        ...(search && { search }),
        ...(roleFilter && { role: roleFilter }),
        ...(activeFilter !== '' && { isActive: activeFilter }),
      });
      const res = await fetch(`/api/admin/users?${params}`, { credentials: 'include' });
      if (!res.ok) {
        const errorData = await res.json().catch(() => ({}));
        throw new Error(errorData.error || 'Failed to load users');
      }
      const data = await res.json();
      setUsers(data.users);
      setTotal(data.total);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to load users');
    } finally {
      setLoading(false);
    }
  }, [page, search, roleFilter, activeFilter]);

  useEffect(() => {
    if (!authLoading && !user) router.push('/login');
    if (!authLoading && user && user.role !== 'admin') router.push('/dashboard');
    if (user?.role === 'admin') fetchUsers();
  }, [user, authLoading, fetchUsers, router]);

  async function handleAction(userId: string, action: string) {
    const res = await fetch('/api/admin/users', {
      method: 'PATCH',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ userId, action }),
    });
    if (res.ok) fetchUsers();
  }

  async function handleDelete() {
    if (!deleteUserId) return;
    const res = await fetch(`/api/admin/users?userId=${deleteUserId}`, {
      method: 'DELETE', credentials: 'include',
    });
    if (res.ok) { setDeleteUserId(null); fetchUsers(); }
  }

  async function handleCreate() {
    setCreateLoading(true); setCreateError('');
    const res = await fetch('/api/admin/users', {
      method: 'POST', credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...createForm, role: 'employer' }),
    });
    if (res.ok) {
      setCreateOpen(false);
      setCreateForm({ email: '', name: '', companyName: '', tempPassword: '' });
      fetchUsers();
    } else {
      const data = await res.json();
      setCreateError(data.error ?? 'Failed to create user');
    }
    setCreateLoading(false);
  }

  if (authLoading) return null;

  return (
    <AppShell maxWidth="xl">
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
        <Box>
          <Typography variant="h4" sx={{ fontWeight: 800 }}>User Management</Typography>
          <Typography color="text.secondary">{total} total users</Typography>
        </Box>
        <Button variant="contained" startIcon={<PersonAdd />} onClick={() => setCreateOpen(true)}>
          Add Employer
        </Button>
      </Box>

      {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}

      {/* Filters */}
      <Paper sx={{ p: 2, mb: 3, display: 'flex', gap: 2, flexWrap: 'wrap', borderRadius: 3 }}>
        <TextField
          size="small" placeholder="Search name or email" value={search}
          onChange={(e) => { setSearch(e.target.value); setPage(1); }}
          slotProps={{ input: { startAdornment: <Search sx={{ mr: 1, color: 'text.secondary' }} /> } }}
          sx={{ minWidth: 240 }}
        />
        <FormControl size="small" sx={{ minWidth: 140 }}>
          <InputLabel>Role</InputLabel>
          <Select value={roleFilter} label="Role" onChange={(e) => { setRoleFilter(e.target.value); setPage(1); }}>
            <MenuItem value="">All roles</MenuItem>
            <MenuItem value="job_seeker">Job Seeker</MenuItem>
            <MenuItem value="employer">Employer</MenuItem>
            <MenuItem value="admin">Admin</MenuItem>
          </Select>
        </FormControl>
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
                  <TableCell>Name</TableCell>
                  <TableCell>Email</TableCell>
                  <TableCell>Role</TableCell>
                  <TableCell>Status</TableCell>
                  <TableCell>Verified</TableCell>
                  <TableCell>Joined</TableCell>
                  <TableCell align="right">Actions</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {users.map((u) => (
                  <TableRow key={u.id} hover>
                    <TableCell>
                      <Typography sx={{ fontWeight: 600 }}>{u.name}</Typography>
                      {u.companyName && <Typography variant="caption" color="text.secondary">{u.companyName}</Typography>}
                    </TableCell>
                    <TableCell>{u.email}</TableCell>
                    <TableCell>
                      <Chip size="small" label={u.role.replace('_', ' ')}
                        color={u.role === 'admin' ? 'error' : u.role === 'employer' ? 'primary' : 'default'} />
                    </TableCell>
                    <TableCell>
                      <Chip size="small" label={u.isActive ? 'Active' : 'Inactive'}
                        color={u.isActive ? 'success' : 'default'} />
                    </TableCell>
                    <TableCell>
                      <Chip size="small" label={u.emailVerified ? 'Verified' : 'Pending'}
                        color={u.emailVerified ? 'success' : 'warning'} variant="outlined" />
                    </TableCell>
                    <TableCell>{u.createdAt ? new Date(u.createdAt).toLocaleDateString() : '—'}</TableCell>
                    <TableCell align="right">
                      <Tooltip title={u.isActive ? 'Deactivate' : 'Activate'}>
                        <IconButton size="small"
                          onClick={() => handleAction(u.id, u.isActive ? 'deactivate' : 'activate')}
                          color={u.isActive ? 'warning' : 'success'}>
                          {u.isActive ? <Cancel fontSize="small" /> : <CheckCircle fontSize="small" />}
                        </IconButton>
                      </Tooltip>
                      <Tooltip title="Delete permanently">
                        <IconButton size="small" color="error" onClick={() => setDeleteUserId(u.id)}>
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
        {/* Pagination */}
        <Box sx={{ p: 2, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <Typography variant="body2" color="text.secondary">
            {total === 0 ? 'No users found' : `Showing ${(page - 1) * 20 + 1}–${Math.min(page * 20, total)} of ${total}`}
          </Typography>
          <Box sx={{ display: 'flex', gap: 1 }}>
            <Button size="small" disabled={page === 1} onClick={() => setPage((p) => p - 1)}>Prev</Button>
            <Button size="small" disabled={page * 20 >= total} onClick={() => setPage((p) => p + 1)}>Next</Button>
          </Box>
        </Box>
      </Paper>

      {/* Create Employer Dialog */}
      <Dialog open={createOpen} onClose={() => setCreateOpen(false)} maxWidth="sm" fullWidth>
        <DialogTitle>Create Employer Account</DialogTitle>
        <DialogContent sx={{ display: 'flex', flexDirection: 'column', gap: 2, pt: 2 }}>
          {createError && <Alert severity="error">{createError}</Alert>}
          <TextField label="Full Name" value={createForm.name}
            onChange={(e) => setCreateForm((f) => ({ ...f, name: e.target.value }))} fullWidth />
          <TextField label="Email" type="email" value={createForm.email}
            onChange={(e) => setCreateForm((f) => ({ ...f, email: e.target.value }))} fullWidth />
          <TextField label="Company Name" value={createForm.companyName}
            onChange={(e) => setCreateForm((f) => ({ ...f, companyName: e.target.value }))} fullWidth />
          <TextField label="Temporary Password" value={createForm.tempPassword}
            onChange={(e) => setCreateForm((f) => ({ ...f, tempPassword: e.target.value }))} fullWidth
            helperText="User will be required to change this on first login." />
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setCreateOpen(false)}>Cancel</Button>
          <Button variant="contained" onClick={handleCreate} disabled={createLoading}>
            {createLoading ? 'Creating...' : 'Create Account'}
          </Button>
        </DialogActions>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <Dialog open={!!deleteUserId} onClose={() => setDeleteUserId(null)}>
        <DialogTitle>Permanently Delete User?</DialogTitle>
        <DialogContent>
          <Alert severity="error">
            This will permanently delete the user and all their data. This action cannot be undone.
          </Alert>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setDeleteUserId(null)}>Cancel</Button>
          <Button color="error" variant="contained" onClick={handleDelete}>Delete Permanently</Button>
        </DialogActions>
      </Dialog>
    </AppShell>
  );
}
