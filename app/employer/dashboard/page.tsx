'use client';

import { useEffect, useState, useCallback } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { useRouter } from 'next/navigation';
import {
  Box, Button, Card, Chip, CircularProgress, Divider, Grid,
  Paper, Table, TableBody, TableCell, TableContainer,
  TableHead, TableRow, Typography, Alert, LinearProgress,
} from '@mui/material';
import PeopleIcon from '@mui/icons-material/People';
import WorkIcon from '@mui/icons-material/Work';
import TrendingUpIcon from '@mui/icons-material/TrendingUp';
import AccessTimeIcon from '@mui/icons-material/AccessTime';
import AddCircleOutlineIcon from '@mui/icons-material/AddCircleOutlined';
import AssessmentIcon from '@mui/icons-material/Assessment';
import CompareArrowsIcon from '@mui/icons-material/CompareArrows';
import EventIcon from '@mui/icons-material/Event';
import { AppShell } from '@/components/layout/AppShell'; // eslint-disable-line @typescript-eslint/no-unused-vars

interface AnalyticsPayload {
  activeJobs: number;
  totalApplications: number;
  averageMatch: number;
  avgTimeToHireDays: number;
  pipeline: Record<string, number>;
  topJobs: Array<{
    id: string | number;
    title: string;
    application_count: number;
    avg_match: number | null;
  }>;
}

const PIPELINE_COLORS: Record<string, string> = {
  applied:     '#3b82f6',
  reviewed:    '#f59e0b',
  shortlisted: '#8b5cf6',
  hired:       '#22c55e',
  rejected:    '#ef4444',
};

const PIPELINE_LABELS: Record<string, string> = {
  applied:     'Applied',
  reviewed:    'Reviewed',
  shortlisted: 'Shortlisted',
  hired:       'Hired',
  rejected:    'Rejected',
};

const EMPTY: AnalyticsPayload = {
  activeJobs: 0,
  totalApplications: 0,
  averageMatch: 0,
  avgTimeToHireDays: 0,
  pipeline: { applied: 0, reviewed: 0, shortlisted: 0, hired: 0, rejected: 0 },
  topJobs: [],
};

export default function EmployerDashboardPage() {
  const { user, loading: authLoading } = useAuth();
  const router = useRouter();
  const [analytics, setAnalytics] = useState<AnalyticsPayload>(EMPTY);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchAnalytics = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await fetch('/api/employer/analytics');
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || 'Failed to load analytics');
      setAnalytics(data.analytics ?? EMPTY);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to load analytics');
      setAnalytics(EMPTY);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (authLoading) return;
    if (!user) { router.push('/login'); return; }
    if (user.role !== 'employer' && user.role !== 'admin') {
      router.push('/dashboard');
      return;
    }
    fetchAnalytics();
  }, [user, authLoading, fetchAnalytics, router]);

  if (authLoading || loading) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '60vh' }}>
        <CircularProgress />
      </Box>
    );
  }

  if (!user) return null;

  const total = analytics.totalApplications;
  const pipelineTotal = Object.values(analytics.pipeline).reduce((s, v) => s + v, 0) || 1;

  return (
    <Box>
      {/* ── Header ── */}
      <Box sx={{ mb: 4, display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 2 }}>
        <Box>
          <Typography variant="h4" sx={{ fontWeight: 800, color: '#1C1917', mb: 0.5 }}>
            Employer Dashboard
          </Typography>
          <Typography color="text.secondary">
            Welcome back, {user.name}. Here's your hiring overview.
          </Typography>
        </Box>
        <Button
          variant="contained"
          startIcon={<AddCircleOutlineIcon />}
          onClick={() => router.push('/employer/jobs')}
          sx={{
            background: 'linear-gradient(135deg, #1B4FDB, #2563EB)',
            borderRadius: 2, fontWeight: 700,
            '&:hover': { background: 'linear-gradient(135deg, #1E40AF, #1E40AF)' },
          }}
        >
          Post a Job
        </Button>
      </Box>

      {error && (
        <Alert severity="error" sx={{ mb: 3, borderRadius: 2 }} onClose={() => setError('')}>
          {error}
        </Alert>
      )}

      {/* ── KPI Cards ── */}
      <Grid container spacing={3} sx={{ mb: 4 }}>
        {[
          {
            label: 'Active Jobs',
            value: analytics.activeJobs,
            icon: <WorkIcon sx={{ color: '#1B4FDB' }} />,
            color: '#eff6ff',
            border: '#bfdbfe',
          },
          {
            label: 'Total Applications',
            value: analytics.totalApplications,
            icon: <PeopleIcon sx={{ color: '#7c3aed' }} />,
            color: '#f5f3ff',
            border: '#ddd6fe',
          },
          {
            label: 'Avg. Match Score',
            value: `${analytics.averageMatch?.toFixed(0) ?? 0}%`,
            icon: <TrendingUpIcon sx={{ color: '#059669' }} />,
            color: '#f0fdf4',
            border: '#bbf7d0',
          },
          {
            label: 'Avg. Days to Hire',
            value: analytics.avgTimeToHireDays > 0 ? `${analytics.avgTimeToHireDays}d` : '—',
            icon: <AccessTimeIcon sx={{ color: '#d97706' }} />,
            color: '#fffbeb',
            border: '#fde68a',
          },
        ].map(({ label, value, icon, color, border }) => (
          <Grid key={label} size={{ xs: 6, md: 3 }}>
            <Card sx={{
              p: 2.5, borderRadius: 3,
              bgcolor: color, border: `1px solid ${border}`,
              boxShadow: 'none',
            }}>
              <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 1 }}>
                <Typography variant="caption" sx={{ fontWeight: 600, color: '#44403C', textTransform: 'uppercase', letterSpacing: 0.5 }}>
                  {label}
                </Typography>
                {icon}
              </Box>
              <Typography variant="h3" sx={{ fontWeight: 800, color: '#1C1917', lineHeight: 1 }}>
                {value}
              </Typography>
            </Card>
          </Grid>
        ))}
      </Grid>

      <Grid container spacing={3} sx={{ mb: 4 }}>
        {/* ── Application Pipeline ── */}
        <Grid size={{ xs: 12, md: 7 }}>
          <Paper sx={{ p: 3, borderRadius: 3, height: '100%', boxShadow: '0 1px 4px rgba(0,0,0,0.08)' }}>
            <Typography variant="h6" sx={{ fontWeight: 700, color: '#1C1917', mb: 2.5 }}>
              Application Pipeline
            </Typography>

            {total === 0 ? (
              <Box sx={{ py: 4, textAlign: 'center' }}>
                <PeopleIcon sx={{ fontSize: 48, color: '#D6D3D1', mb: 1 }} />
                <Typography color="text.secondary">No applications yet. Post a job to get started.</Typography>
                <Button
                  variant="outlined" size="small" sx={{ mt: 2 }}
                  onClick={() => router.push('/employer/jobs')}
                >
                  Post a Job
                </Button>
              </Box>
            ) : (
              <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.5 }}>
                {Object.entries(analytics.pipeline).map(([status, count]) => {
                  const pct = Math.round((count / pipelineTotal) * 100);
                  const color = PIPELINE_COLORS[status] ?? '#A8A29E';
                  return (
                    <Box key={status}>
                      <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 0.5 }}>
                        <Typography variant="body2" sx={{ fontWeight: 600, color: '#292524' }}>
                          {PIPELINE_LABELS[status] ?? status}
                        </Typography>
                        <Typography variant="body2" sx={{ color: '#78716C' }}>
                          {count} ({pct}%)
                        </Typography>
                      </Box>
                      <LinearProgress
                        variant="determinate"
                        value={pct}
                        sx={{
                          height: 8, borderRadius: 4,
                          bgcolor: '#f1f5f9',
                          '& .MuiLinearProgress-bar': { bgcolor: color, borderRadius: 4 },
                        }}
                      />
                    </Box>
                  );
                })}
              </Box>
            )}
          </Paper>
        </Grid>

        {/* ── Quick Actions ── */}
        <Grid size={{ xs: 12, md: 5 }}>
          <Paper sx={{ p: 3, borderRadius: 3, height: '100%', boxShadow: '0 1px 4px rgba(0,0,0,0.08)' }}>
            <Typography variant="h6" sx={{ fontWeight: 700, color: '#1C1917', mb: 2.5 }}>
              Quick Actions
            </Typography>
            <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.5 }}>
              {[
                { label: 'Manage Jobs', icon: <WorkIcon />, path: '/employer/jobs', variant: 'contained' as const },
                { label: 'Review Candidates', icon: <PeopleIcon />, path: '/employer/pipeline', variant: 'outlined' as const },
                { label: 'AI Insights', icon: <AssessmentIcon />, path: '/employer/insights', variant: 'outlined' as const },
                { label: 'Compare Candidates', icon: <CompareArrowsIcon />, path: '/employer/compare', variant: 'outlined' as const },
                { label: 'Interviews', icon: <EventIcon />, path: '/employer/interviews', variant: 'outlined' as const },
              ].map(({ label, icon, path, variant }) => (
                <Button
                  key={label}
                  fullWidth
                  variant={variant}
                  startIcon={icon}
                  onClick={() => router.push(path)}
                  sx={{
                    justifyContent: 'flex-start',
                    borderRadius: 2,
                    fontWeight: 600,
                    py: 1,
                    ...(variant === 'contained' ? {
                      background: 'linear-gradient(135deg, #1B4FDB, #2563EB)',
                      '&:hover': { background: 'linear-gradient(135deg, #1E40AF, #1E40AF)' },
                    } : {
                      borderColor: '#E7E5E4',
                      color: '#292524',
                      '&:hover': { bgcolor: '#FAFAF9', borderColor: '#D6D3D1' },
                    }),
                  }}
                >
                  {label}
                </Button>
              ))}
            </Box>
          </Paper>
        </Grid>
      </Grid>

      {/* ── Top Performing Jobs ── */}
      <Paper sx={{ p: 3, borderRadius: 3, boxShadow: '0 1px 4px rgba(0,0,0,0.08)' }}>
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2.5 }}>
          <Typography variant="h6" sx={{ fontWeight: 700, color: '#1C1917' }}>
            Top Performing Jobs
          </Typography>
          <Button
            variant="outlined" size="small"
            onClick={() => router.push('/employer/jobs')}
            sx={{ borderColor: '#E7E5E4', color: '#292524', borderRadius: 2 }}
          >
            View All
          </Button>
        </Box>

        {analytics.topJobs.length === 0 ? (
          <Box sx={{ py: 4, textAlign: 'center' }}>
            <Typography color="text.secondary">
              No jobs posted yet.{' '}
              <Button size="small" onClick={() => router.push('/employer/jobs')}>Post your first job</Button>
            </Typography>
          </Box>
        ) : (
          <TableContainer>
            <Table size="small">
              <TableHead>
                <TableRow sx={{ bgcolor: '#FAFAF9' }}>
                  <TableCell sx={{ fontWeight: 700, color: '#44403C' }}>Job Title</TableCell>
                  <TableCell sx={{ fontWeight: 700, color: '#44403C' }} align="center">Applications</TableCell>
                  <TableCell sx={{ fontWeight: 700, color: '#44403C' }} align="center">Avg Match</TableCell>
                  <TableCell sx={{ fontWeight: 700, color: '#44403C' }} align="right">Action</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {analytics.topJobs.map(job => (
                  <TableRow key={job.id} hover>
                    <TableCell sx={{ fontWeight: 600, color: '#292524' }}>{job.title}</TableCell>
                    <TableCell align="center">
                      <Chip
                        label={job.application_count}
                        size="small"
                        sx={{ bgcolor: '#eff6ff', color: '#1B4FDB', fontWeight: 700, minWidth: 32 }}
                      />
                    </TableCell>
                    <TableCell align="center">
                      <Typography variant="body2" sx={{ color: '#059669', fontWeight: 600 }}>
                        {job.avg_match ? `${Number(job.avg_match).toFixed(0)}%` : '—'}
                      </Typography>
                    </TableCell>
                    <TableCell align="right">
                      <Button
                        size="small" variant="text"
                        onClick={() => router.push(`/employer/pipeline?jobId=${job.id}`)}
                        sx={{ color: '#1B4FDB', fontWeight: 600, fontSize: '0.75rem' }}
                      >
                        View Pipeline
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
        )}
      </Paper>
    </Box>
  );
}
