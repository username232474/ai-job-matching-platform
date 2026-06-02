'use client';

import { useState, useEffect } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { useRouter } from 'next/navigation';
import {
  Container,
  Box,
  Typography,
  Paper,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Chip,
  CircularProgress,
  Tabs,
  Tab,
  Button,
} from '@mui/material';
import ClientDate from '@/components/ClientDate';

interface Application {
  id: number;
  job_id: number;
  job_title: string;
  status: string;
  match_score: number;
  applied_at: string;
  employer_name: string;
  location: string;
  job_type: string;
}

const statusColors: Record<string, 'default' | 'primary' | 'success' | 'warning' | 'error' | 'info'> = {
  applied: 'warning',
  reviewed: 'info',
  shortlisted: 'primary',
  hired: 'success',
  rejected: 'error',
};

const statusLabels: Record<string, string> = {
  applied: 'Applied',
  reviewed: 'Under Review',
  shortlisted: 'Shortlisted',
  hired: 'Hired!',
  rejected: 'Not Selected',
};

export default function ApplicationsPage() {
  const { user, loading: authLoading } = useAuth();
  const router = useRouter();
  const [applications, setApplications] = useState<Application[]>([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState(0);

  useEffect(() => {
    if (!authLoading && !user) {
      router.push('/login');
    }
    if (user) {
      fetchApplications();
    }
  }, [user, authLoading]);

  const fetchApplications = async () => {
    try {
      const res = await fetch('/api/applications');
      const data = await res.json();
      setApplications(data.applications || []);
    } catch (error) {
      console.error('Error fetching applications:', error);
    } finally {
      setLoading(false);
    }
  };

  const filteredApplications = applications.filter(app => {
    if (tab === 0) return true;
    if (tab === 1) return app.status === 'applied';
    if (tab === 2) return app.status === 'reviewed' || app.status === 'shortlisted';
    if (tab === 3) return app.status === 'hired';
    return true;
  });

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
    <Container maxWidth="lg" sx={{ py: 4 }}>
      <Typography variant="h4" sx={{ fontWeight: 800, mb: 3 }}>
        My Applications
      </Typography>

      <Paper sx={{ mb: 3 }}>
        <Tabs value={tab} onChange={(e, v) => setTab(v)}>
          <Tab label={`All (${applications.length})`} />
          <Tab label={`Pending (${applications.filter(a => a.status === 'applied').length})`} />
          <Tab label={`In Progress (${applications.filter(a => a.status === 'reviewed' || a.status === 'shortlisted').length})`} />
          <Tab label={`Hired (${applications.filter(a => a.status === 'hired').length})`} />
        </Tabs>
      </Paper>

      {filteredApplications.length === 0 ? (
        <Paper sx={{ p: 6, textAlign: 'center' }}>
          <Typography variant="h6" gutterBottom>No applications yet</Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
            Start applying to jobs to see them here
          </Typography>
          <Button variant="contained" onClick={() => router.push('/jobs')}>
            Browse Jobs
          </Button>
        </Paper>
      ) : (
        <TableContainer component={Paper}>
          <Table>
            <TableHead>
              <TableRow sx={{ bgcolor: '#f5f5f5' }}>
                <TableCell>Job Title</TableCell>
                <TableCell>Company</TableCell>
                <TableCell>Applied On</TableCell>
                <TableCell>Match Score</TableCell>
                <TableCell>Status</TableCell>
                <TableCell align="center">Actions</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {filteredApplications.map((app) => (
                <TableRow key={app.id} hover>
                  <TableCell>
                    <Typography variant="subtitle2" sx={{ fontWeight: 600 }}>
                      {app.job_title}
                    </Typography>
                    <Typography variant="caption" color="text.secondary">
                      {app.job_type} • {app.location || 'Remote'}
                    </Typography>
                  </TableCell>
                  <TableCell>{app.employer_name}</TableCell>
                  <TableCell>
                    <ClientDate iso={app.applied_at} format="date" />
                  </TableCell>
                  <TableCell>
                    <Chip 
                      label={`${app.match_score || 0}% Match`} 
                      size="small" 
                      color={app.match_score >= 70 ? 'success' : app.match_score >= 50 ? 'warning' : 'default'}
                    />
                  </TableCell>
                  <TableCell>
                    <Chip 
                      label={statusLabels[app.status] || app.status} 
                      size="small" 
                      color={statusColors[app.status] || 'default'}
                    />
                  </TableCell>
                  <TableCell align="center">
                    <Button 
                      size="small" 
                      onClick={() => router.push(`/jobs/${app.job_id}`)}
                    >
                      View Job
                    </Button>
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
