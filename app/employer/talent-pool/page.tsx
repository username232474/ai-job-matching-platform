'use client';

import { useEffect, useState } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { useRouter } from 'next/navigation';
import {
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  CircularProgress,
  Paper,
  Typography,
} from '@mui/material';

interface CandidateRecord {
  seeker_id: number;
  seeker_name: string;
  seeker_email: string;
  job_title: string;
  status: string;
  match_score: number | null;
  skills: string[];
}

export default function EmployerTalentPoolPage() {
  const { user, loading: authLoading } = useAuth();
  const router = useRouter();
  const [pool, setPool] = useState<CandidateRecord[]>([]);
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
      fetchTalentPool();
    }
  }, [user, authLoading]);

  const fetchTalentPool = async () => {
    setLoading(true);
    const res = await fetch('/api/employer/candidates');
    if (res.ok) {
      const data = await res.json();
      setPool(data.candidates || []);
    }
    setLoading(false);
  };

  if (authLoading || loading) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '60vh' }}>
        <CircularProgress />
      </Box>
    );
  }

  return (
    <>
      <Box sx={{ mb: 4, display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 2 }}>
        <Box>
          <Typography variant="h4" sx={{ fontWeight: 800, mb: 1 }}>
            Talent Pool
          </Typography>
          <Typography color="text.secondary">Browse your candidate pipeline and identify high-potential talent for future roles.</Typography>
        </Box>
        <Button variant="contained" onClick={fetchTalentPool}>
          Refresh Pool
        </Button>
      </Box>

      {pool.length === 0 ? (
        <Paper sx={{ p: 6, textAlign: 'center' }}>
          <Typography>No talent pool data available yet.</Typography>
          <Button sx={{ mt: 2 }} variant="contained" onClick={() => router.push('/employer/jobs')}>
            Add more jobs
          </Button>
        </Paper>
      ) : (
        <Box sx={{ display: 'grid', gap: 3, gridTemplateColumns: { xs: '1fr', md: 'repeat(2, minmax(0, 1fr))' } }}>
          {pool.map(candidate => (
            <Card key={`${candidate.seeker_id}-${candidate.job_title}`} sx={{ minHeight: 220, display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
              <CardContent>
                <Typography variant="h6" sx={{ fontWeight: 700 }}>{candidate.seeker_name}</Typography>
                <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>{candidate.seeker_email}</Typography>
                <Typography variant="subtitle2" sx={{ mb: 1 }}>Applied for: {candidate.job_title}</Typography>
                <Typography variant="body2" sx={{ mb: 1 }}>Match: {candidate.match_score ? `${candidate.match_score.toFixed(0)}%` : 'Pending'}</Typography>
                <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1, mb: 1 }}>
                  {candidate.skills.slice(0, 4).map(skill => (
                    <Chip key={skill} label={skill} size="small" />
                  ))}
                </Box>
                <Chip label={candidate.status} color={candidate.status === 'hired' ? 'success' : candidate.status === 'selected' ? 'primary' : 'default'} />
              </CardContent>
              <Box sx={{ p: 2 }}>
                <Button fullWidth variant="outlined" onClick={() => router.push('/employer/pipeline')}>
                  Manage Candidate
                </Button>
              </Box>
            </Card>
          ))}
        </Box>
      )}
    </>
  );
}
