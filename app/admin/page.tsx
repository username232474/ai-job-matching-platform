'use client';

import { useState, useEffect } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { useRouter } from 'next/navigation';
import {
  Container,
  Box,
  Typography,
  Grid,
  Card,
  CardContent,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Paper,
  Chip,
  CircularProgress,
} from '@mui/material';

interface SystemHealth {
  totalUsers: number;
  totalJobs: number;
  totalApplications: number;
  aiQueueSize: number;
  avgMatchScore: number;
  apiLatency: number;
}

export default function AdminPage() {
  const { user, loading: authLoading } = useAuth();
  const router = useRouter();
  const [health, setHealth] = useState<SystemHealth | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!authLoading && (!user || user.role !== 'admin')) {
      router.push('/login');
    }
    if (user && user.role === 'admin') {
      fetchSystemHealth();
    }
  }, [user, authLoading]);

  const fetchSystemHealth = async () => {
    try {
      const res = await fetch('/api/admin/health');
      const data = await res.json();
      setHealth(data);
    } catch (error) {
      console.error('Error fetching health:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading || authLoading) {
    return (
      <Container>
        <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '60vh' }}>
          <CircularProgress />
        </Box>
      </Container>
    );
  }

  return (
    <Container maxWidth="xl" sx={{ py: 4 }}>
      <Typography variant="h4" sx={{ fontWeight: 800, mb: 4 }}>
        Admin Dashboard
      </Typography>

      <Grid container spacing={3} sx={{ mb: 4 }}>
        <Grid size={{ xs: 12, sm: 6, md: 3 }}>
          <Card>
            <CardContent>
              <Typography variant="body2" color="text.secondary">Total Users</Typography>
              <Typography variant="h3">{health?.totalUsers || 0}</Typography>
            </CardContent>
          </Card>
        </Grid>
        <Grid size={{ xs: 12, sm: 6, md: 3 }}>
          <Card>
            <CardContent>
              <Typography variant="body2" color="text.secondary">Total Jobs</Typography>
              <Typography variant="h3">{health?.totalJobs || 0}</Typography>
            </CardContent>
          </Card>
        </Grid>
        <Grid size={{ xs: 12, sm: 6, md: 3 }}>
          <Card>
            <CardContent>
              <Typography variant="body2" color="text.secondary">Applications</Typography>
              <Typography variant="h3">{health?.totalApplications || 0}</Typography>
            </CardContent>
          </Card>
        </Grid>
        <Grid size={{ xs: 12, sm: 6, md: 3 }}>
          <Card>
            <CardContent>
              <Typography variant="body2" color="text.secondary">Avg Match Score</Typography>
              <Typography variant="h3">{health?.avgMatchScore || 0}%</Typography>
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      <Paper sx={{ p: 3 }}>
        <Typography variant="h6" sx={{ fontWeight: 600, mb: 2 }}>AI System Health</Typography>
        <TableContainer>
          <Table>
            <TableHead>
              <TableRow>
                <TableCell>Metric</TableCell>
                <TableCell>Status</TableCell>
                <TableCell>Value</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              <TableRow>
                <TableCell>AI Queue Size</TableCell>
                <TableCell>
                  <Chip label={health?.aiQueueSize === 0 ? "Healthy" : "Processing"} color={health?.aiQueueSize === 0 ? "success" : "warning"} size="small" />
                </TableCell>
                <TableCell>{health?.aiQueueSize || 0} jobs</TableCell>
              </TableRow>
              <TableRow>
                <TableCell>API Latency</TableCell>
                <TableCell>
                  <Chip label={health?.apiLatency && health.apiLatency < 200 ? "Good" : "Slow"} color={health?.apiLatency && health.apiLatency < 200 ? "success" : "error"} size="small" />
                </TableCell>
                <TableCell>{health?.apiLatency || 0}ms</TableCell>
              </TableRow>
            </TableBody>
          </Table>
        </TableContainer>
      </Paper>
    </Container>
  );
}
