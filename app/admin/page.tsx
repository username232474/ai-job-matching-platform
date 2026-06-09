'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import {
  Box,
  Typography,
  Paper,
  Grid,
  Chip,
  CircularProgress,
  Alert,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
  TableContainer,
  Button,
  Card,
  CardContent,
  CardActionArea,
} from '@mui/material';
import {
  People, Work, History, MonitorHeart,
} from '@mui/icons-material';
import { AppShell } from '@/components/layout/AppShell';
import { useAuth } from '@/contexts/AuthContext';

interface MonitoringData {
  workers: { total: number; healthy: number; unhealthy: number; details: { name: string; status: string }[] };
  queues: { total: number; healthy: number; unhealthy: number; details: { name: string; status: string }[] };
  alerts: { unhealthyWorkers: string[]; unhealthyQueues: string[] };
}

export default function AdminPage() {
  const { user, loading: authLoading } = useAuth();
  const router = useRouter();
  const [data, setData] = useState<MonitoringData | null>(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!authLoading && !user) {
      router.push('/login');
      return;
    }
    if (user && user.role !== 'admin') {
      router.push('/dashboard');
      return;
    }
    if (user?.role === 'admin') {
      fetch('/api/admin/monitoring', { credentials: 'include' })
        .then(async (res) => {
          if (!res.ok) throw new Error('Failed to load monitoring');
          return res.json();
        })
        .then(setData)
        .catch(() => setError('Could not load system health data.'))
        .finally(() => setLoading(false));
    }
  }, [user, authLoading, router]);

  if (authLoading || loading) {
    return (
      <AppShell maxWidth="xl">
        <Box sx={{ display: 'flex', justifyContent: 'center', py: 8 }}>
          <CircularProgress />
        </Box>
      </AppShell>
    );
  }

  if (!user || user.role !== 'admin') return null;

  return (
    <AppShell maxWidth="xl">
      <Typography variant="h4" sx={{ fontWeight: 800, mb: 1 }}>
        Operations dashboard
      </Typography>
      <Typography variant="body1" color="text.secondary" sx={{ mb: 4 }}>
        AI workers, queues, and platform health — real-time infrastructure view.
      </Typography>

      {error && (
        <Alert severity="error" sx={{ mb: 3 }}>
          {error}
        </Alert>
      )}

      {data && (
        <>
          {/* Quick nav cards */}
          <Grid container spacing={2} sx={{ mb: 4 }}>
            {[
              { href: '/admin/users', icon: <People />, label: 'User Management', desc: 'Manage accounts, roles, and access' },
              { href: '/admin/jobs', icon: <Work />, label: 'Job Moderation', desc: 'Review and moderate job listings' },
              { href: '/admin/audit', icon: <History />, label: 'Audit Logs', desc: 'Track all platform admin actions' },
              { href: '/admin', icon: <MonitorHeart />, label: 'System Health', desc: 'Workers and queue monitoring' },
            ].map((item) => (
              <Grid key={item.href} size={{ xs: 12, sm: 6, md: 3 }}>
                <Card sx={{ borderRadius: 3, height: '100%' }}>
                  <CardActionArea component={Link} href={item.href} sx={{ p: 2, height: '100%' }}>
                    <CardContent sx={{ p: 0 }}>
                      <Box sx={{ color: 'primary.main', mb: 1 }}>{item.icon}</Box>
                      <Typography sx={{ fontWeight: 700 }}>{item.label}</Typography>
                      <Typography variant="body2" color="text.secondary">{item.desc}</Typography>
                    </CardContent>
                  </CardActionArea>
                </Card>
              </Grid>
            ))}
          </Grid>

          <Grid container spacing={3} sx={{ mb: 4 }}>
            <Grid size={{ xs: 12, sm: 6, md: 3 }}>
              <Paper sx={{ p: 3, borderRadius: 3 }}>
                <Typography color="text.secondary" variant="body2">
                  Workers healthy
                </Typography>
                <Typography variant="h4" sx={{ fontWeight: 700 }}>
                  {data.workers.healthy}/{data.workers.total}
                </Typography>
              </Paper>
            </Grid>
            <Grid size={{ xs: 12, sm: 6, md: 3 }}>
              <Paper sx={{ p: 3, borderRadius: 3 }}>
                <Typography color="text.secondary" variant="body2">
                  Queues healthy
                </Typography>
                <Typography variant="h4" sx={{ fontWeight: 700 }}>
                  {data.queues.healthy}/{data.queues.total}
                </Typography>
              </Paper>
            </Grid>
            <Grid size={{ xs: 12, sm: 6, md: 3 }}>
              <Paper sx={{ p: 3, borderRadius: 3 }}>
                <Typography color="text.secondary" variant="body2">
                  Active alerts
                </Typography>
                <Typography variant="h4" sx={{ fontWeight: 700, color: 'error.main' }}>
                  {data.alerts.unhealthyWorkers.length + data.alerts.unhealthyQueues.length}
                </Typography>
              </Paper>
            </Grid>
            <Grid size={{ xs: 12, sm: 6, md: 3 }}>
              <Paper sx={{ p: 3, borderRadius: 3 }}>
                <Typography color="text.secondary" variant="body2">
                  Platform status
                </Typography>
                <Chip
                  label={
                    data.alerts.unhealthyWorkers.length + data.alerts.unhealthyQueues.length === 0
                      ? 'Operational'
                      : 'Degraded'
                  }
                  color={
                    data.alerts.unhealthyWorkers.length + data.alerts.unhealthyQueues.length === 0
                      ? 'success'
                      : 'warning'
                  }
                  sx={{ mt: 1 }}
                />
              </Paper>
            </Grid>
          </Grid>

          <Paper sx={{ p: 3, borderRadius: 3, mb: 3 }}>
            <Typography variant="h6" sx={{ fontWeight: 700, mb: 2 }}>
              AI workers
            </Typography>
            <TableContainer>
              <Table size="small">
                <TableHead>
                  <TableRow>
                    <TableCell>Worker</TableCell>
                    <TableCell>Status</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {(data.workers.details ?? []).map((w) => (
                    <TableRow key={w.name}>
                      <TableCell>{w.name}</TableCell>
                      <TableCell>
                        <Chip
                          size="small"
                          label={w.status}
                          color={w.status === 'healthy' ? 'success' : 'error'}
                        />
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </TableContainer>
          </Paper>

          <Paper sx={{ p: 3, borderRadius: 3 }}>
            <Typography variant="h6" sx={{ fontWeight: 700, mb: 2 }}>
              Job queues
            </Typography>
            <TableContainer>
              <Table size="small">
                <TableHead>
                  <TableRow>
                    <TableCell>Queue</TableCell>
                    <TableCell>Status</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {(data.queues.details ?? []).map((q) => (
                    <TableRow key={q.name}>
                      <TableCell>{q.name}</TableCell>
                      <TableCell>
                        <Chip
                          size="small"
                          label={q.status}
                          color={q.status === 'healthy' ? 'success' : 'error'}
                        />
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </TableContainer>
          </Paper>
        </>
      )}
    </AppShell>
  );
}
