'use client';

import { useEffect, useState, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import {
  Box, Typography, Paper, Table, TableBody, TableCell, TableContainer,
  TableHead, TableRow, Chip, Button, TextField, CircularProgress,
  Alert, FormControl, InputLabel, Select, MenuItem,
} from '@mui/material';
import { AppShell } from '@/components/layout/AppShell';
import { useAuth } from '@/contexts/AuthContext';

interface AuditLog {
  id: number; user_id: string; action: string; entity_type: string;
  entity_id: string; ip_address: string; timestamp: string;
  new_values: Record<string, unknown>; old_values: Record<string, unknown>;
}

const ACTION_COLORS: Record<string, 'error' | 'warning' | 'success' | 'info' | 'default'> = {
  ADMIN_DELETE_USER: 'error',
  ADMIN_DELETE_JOB: 'error',
  GDPR_DELETE: 'error',
  ADMIN_DEACTIVATE_USER: 'warning',
  ADMIN_REMOVE_JOB: 'warning',
  FRAUD_BOT_DETECTED: 'error',
  FRAUD_SUSPICIOUS_EMPLOYER: 'warning',
  FRAUD_DUPLICATE_RESUMES: 'warning',
  ADMIN_CREATE_USER: 'success',
  ADMIN_ACTIVATE_USER: 'success',
  GDPR_EXPORT: 'info',
};

export default function AuditLogsPage() {
  const { user, loading: authLoading } = useAuth();
  const router = useRouter();

  const [logs, setLogs] = useState<AuditLog[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [actionFilter, setActionFilter] = useState('');
  const [entityFilter, setEntityFilter] = useState('');

  const fetchLogs = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({
        limit: '50',
        offset: String((page - 1) * 50),
        ...(actionFilter && { action: actionFilter }),
        ...(entityFilter && { entityType: entityFilter }),
      });
      const res = await fetch(`/api/admin/audit?${params}`, { credentials: 'include' });
      if (!res.ok) throw new Error('Failed to load audit logs');
      const data = await res.json();
      setLogs(data.logs);
      setTotal(data.total);
    } catch {
      setError('Failed to load audit logs');
    } finally {
      setLoading(false);
    }
  }, [page, actionFilter, entityFilter]);

  useEffect(() => {
    if (!authLoading && !user) router.push('/login');
    if (!authLoading && user && user.role !== 'admin') router.push('/dashboard');
    if (user?.role === 'admin') fetchLogs();
  }, [user, authLoading, fetchLogs, router]);

  if (authLoading) return null;

  return (
    <AppShell maxWidth="xl">
      <Box sx={{ mb: 3 }}>
        <Typography variant="h4" sx={{ fontWeight: 800 }}>Audit Logs</Typography>
        <Typography color="text.secondary">{total} total log entries</Typography>
      </Box>

      {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}

      <Paper sx={{ p: 2, mb: 3, display: 'flex', gap: 2, flexWrap: 'wrap', borderRadius: 3 }}>
        <FormControl size="small" sx={{ minWidth: 240 }}>
          <InputLabel>Filter by action</InputLabel>
          <Select value={actionFilter} label="Filter by action"
            onChange={(e) => { setActionFilter(e.target.value); setPage(1); }}>
            <MenuItem value="">All actions</MenuItem>
            <MenuItem value="ADMIN_CREATE_USER">Create User</MenuItem>
            <MenuItem value="ADMIN_DELETE_USER">Delete User</MenuItem>
            <MenuItem value="ADMIN_ACTIVATE_USER">Activate User</MenuItem>
            <MenuItem value="ADMIN_DEACTIVATE_USER">Deactivate User</MenuItem>
            <MenuItem value="ADMIN_CHANGE_ROLE">Change Role</MenuItem>
            <MenuItem value="ADMIN_DELETE_JOB">Delete Job</MenuItem>
            <MenuItem value="ADMIN_REMOVE_JOB">Remove Job</MenuItem>
            <MenuItem value="GDPR_EXPORT">GDPR Export</MenuItem>
            <MenuItem value="GDPR_DELETE">GDPR Delete</MenuItem>
            <MenuItem value="FRAUD_BOT_DETECTED">Bot Detected</MenuItem>
            <MenuItem value="FRAUD_SUSPICIOUS_EMPLOYER">Suspicious Employer</MenuItem>
            <MenuItem value="FRAUD_DUPLICATE_RESUMES">Duplicate Resumes</MenuItem>
          </Select>
        </FormControl>
        <FormControl size="small" sx={{ minWidth: 160 }}>
          <InputLabel>Entity type</InputLabel>
          <Select value={entityFilter} label="Entity type"
            onChange={(e) => { setEntityFilter(e.target.value); setPage(1); }}>
            <MenuItem value="">All</MenuItem>
            <MenuItem value="user">User</MenuItem>
            <MenuItem value="job">Job</MenuItem>
            <MenuItem value="resume">Resume</MenuItem>
            <MenuItem value="employer">Employer</MenuItem>
          </Select>
        </FormControl>
      </Paper>

      <Paper sx={{ borderRadius: 3 }}>
        {loading ? (
          <Box sx={{ display: 'flex', justifyContent: 'center', py: 6 }}><CircularProgress /></Box>
        ) : (
          <TableContainer sx={{ overflowX: "auto" }}>
            <Table size="small">
              <TableHead>
                <TableRow>
                  <TableCell>Timestamp</TableCell>
                  <TableCell>Action</TableCell>
                  <TableCell>Entity</TableCell>
                  <TableCell>Actor (User ID)</TableCell>
                  <TableCell>IP Address</TableCell>
                  <TableCell>Details</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {logs.map((log) => (
                  <TableRow key={log.id} hover>
                    <TableCell sx={{ whiteSpace: 'nowrap' }}>
                      {new Date(log.timestamp).toLocaleString()}
                    </TableCell>
                    <TableCell>
                      <Chip size="small" label={log.action}
                        color={ACTION_COLORS[log.action] ?? 'default'} />
                    </TableCell>
                    <TableCell>
                      {log.entity_type && (
                        <Typography variant="caption">
                          {log.entity_type}{log.entity_id ? ` #${log.entity_id.slice(0, 8)}` : ''}
                        </Typography>
                      )}
                    </TableCell>
                    <TableCell>
                      <Typography variant="caption" sx={{ fontFamily: 'monospace' }}>
                        {log.user_id ? log.user_id.slice(0, 12) + '...' : 'system'}
                      </Typography>
                    </TableCell>
                    <TableCell>
                      <Typography variant="caption">{log.ip_address ?? '—'}</Typography>
                    </TableCell>
                    <TableCell>
                      {log.new_values && (
                        <Typography variant="caption" sx={{ fontFamily: 'monospace', fontSize: '10px' }}>
                          {JSON.stringify(log.new_values).slice(0, 60)}...
                        </Typography>
                      )}
                    </TableCell>
                  </TableRow>
                ))}
                {logs.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={6} align="center">
                      <Typography color="text.secondary" sx={{ py: 3 }}>No audit logs found</Typography>
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </TableContainer>
        )}
        <Box sx={{ p: 2, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <Typography variant="body2" color="text.secondary">
            {total} entries total
          </Typography>
          <Box sx={{ display: 'flex', gap: 1 }}>
            <Button size="small" disabled={page === 1} onClick={() => setPage((p) => p - 1)}>Prev</Button>
            <Button size="small" disabled={page * 50 >= total} onClick={() => setPage((p) => p + 1)}>Next</Button>
          </Box>
        </Box>
      </Paper>
    </AppShell>
  );
}
