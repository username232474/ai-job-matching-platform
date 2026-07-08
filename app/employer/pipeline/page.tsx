'use client';

import { useEffect, useState } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { useRouter } from 'next/navigation';
import {
  Box,
  Button,
  Card,
  Chip,
  CircularProgress,
  Container,
  Paper,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Typography,
} from '@mui/material';
import ClientDate from '@/components/ClientDate';

interface CandidateRow {
  application_id: number;
  status: string;
  match_score: number | null;
  applied_at: string;
  seeker_id: number;
  seeker_name: string;
  seeker_email: string;
  job_id: number;
  job_title: string;
  job_location: string;
  skills: string[];
}

export default function EmployerPipelinePage() {
  const { user, loading: authLoading } = useAuth();
  const router = useRouter();
  const [candidates, setCandidates] = useState<CandidateRow[]>([]);
  const [pipeline, setPipeline] = useState<Record<string, number>>({});
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!authLoading && !user) {
      router.push('/login');
      return;
    }

    if (user && user.role !== 'employer') {
      router.push('/dashboard');
      return;
    }

    if (user) {
      fetchCandidates();
    }
  }, [user, authLoading]);

  const fetchCandidates = async () => {
    setLoading(true);
    const res = await fetch('/api/employer/candidates');
    if (res.ok) {
      const data = await res.json();
      setCandidates(data.candidates || []);
      setPipeline(data.pipeline || {});
    }
    setLoading(false);
  };

  if (authLoading || loading) {
    return (
      <Container sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '60vh' }}>
        <CircularProgress />
      </Container>
    );
  }

  return (
    <>
      <Box sx={{ mb: 4, display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 2 }}>
        <Box>
          <Typography variant="h4" sx={{ fontWeight: 800, mb: 1 }}>
            Applicant Pipeline
          </Typography>
          <Typography color="text.secondary">Review candidate progress across application stages and focus on next steps for each active role.</Typography>
        </Box>
        <Button variant="contained" onClick={() => router.push('/employer/insights')}>
          Refresh Insights
        </Button>
      </Box>

      <Box sx={{ display: 'grid', gap: 3, mb: 4, gridTemplateColumns: { xs: '1fr', sm: 'repeat(2, minmax(0, 1fr))', md: 'repeat(4, minmax(0, 1fr))' } }}>
        {Object.entries(pipeline).map(([status, total]) => (
          <Card sx={{ p: 2 }} key={status}>
            <Typography variant="subtitle2" color="text.secondary" gutterBottom>
              {status.replace('_', ' ').toUpperCase()}
            </Typography>
            <Typography variant="h3" sx={{ fontWeight: 700 }}>{total}</Typography>
          </Card>
        ))}
      </Box>

      <Paper sx={{ p: 3 }}>
        <Typography variant="h6" sx={{ fontWeight: 700, mb: 2 }}>Recent Applicants</Typography>
        {candidates.length === 0 ? (
          <Box sx={{ textAlign: 'center', py: 8 }}>
            <Typography>No applications submitted yet.</Typography>
            <Button sx={{ mt: 2 }} variant="contained" onClick={() => router.push('/employer/jobs')}>
              Post a New Job
            </Button>
          </Box>
        ) : (
          <TableContainer sx={{ overflowX: "auto" }}>
            <Table>
              <TableHead>
                <TableRow>
                  <TableCell>Candidate</TableCell>
                  <TableCell>Job</TableCell>
                  <TableCell>Status</TableCell>
                  <TableCell>Match</TableCell>
                  <TableCell>Applied</TableCell>
                  <TableCell>Skills</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {candidates.map(candidate => (
                  <TableRow key={candidate.application_id} hover>
                    <TableCell>
                      <Typography sx={{ fontWeight: 700 }}>{candidate.seeker_name}</Typography>
                      <Typography variant="body2" color="text.secondary">{candidate.seeker_email}</Typography>
                    </TableCell>
                    <TableCell>{candidate.job_title}</TableCell>
                    <TableCell>
                      <Chip label={candidate.status} size="small" color={candidate.status === 'hired' ? 'success' : candidate.status === 'selected' ? 'primary' : 'default'} />
                    </TableCell>
                    <TableCell>{candidate.match_score ? `${candidate.match_score.toFixed(0)}%` : 'Pending'}</TableCell>
                    <TableCell><ClientDate iso={candidate.applied_at} format="date" /></TableCell>
                    <TableCell>{candidate.skills.join(', ') || 'No skills yet'}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
        )}
      </Paper>
    </>
  );
}
