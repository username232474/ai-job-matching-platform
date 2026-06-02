'use client';

import { useEffect, useMemo, useState } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { useRouter } from 'next/navigation';
import {
  Box,
  Button,
  Card,
  CardContent,
  CircularProgress,
  Container,
  FormControl,
  InputLabel,
  MenuItem,
  Select,
  SelectChangeEvent,
  Typography,
} from '@mui/material';
import ClientDate from '@/components/ClientDate';

interface ComparisonCandidate {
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

export default function EmployerComparePage() {
  const { user, loading: authLoading } = useAuth();
  const router = useRouter();
  const [candidates, setCandidates] = useState<ComparisonCandidate[]>([]);
  const [selectedA, setSelectedA] = useState<number | null>(null);
  const [selectedB, setSelectedB] = useState<number | null>(null);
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
    const res = await fetch('/api/employer/candidate-comparison');
    if (res.ok) {
      const data = await res.json();
      setCandidates(data.candidates || []);
    }
    setLoading(false);
  };

  useEffect(() => {
    if (!selectedA && candidates.length > 0) {
      setSelectedA(candidates[0].application_id);
    }
    if (!selectedB && candidates.length > 1) {
      setSelectedB(candidates[1].application_id);
    }
  }, [candidates, selectedA, selectedB]);

  const candidateA = useMemo(
    () => candidates.find((item) => item.application_id === selectedA) ?? null,
    [candidates, selectedA]
  );
  const candidateB = useMemo(
    () => candidates.find((item) => item.application_id === selectedB) ?? null,
    [candidates, selectedB]
  );

  const handleSelection = (setter: (value: number) => void) => (event: SelectChangeEvent<number>) => {
    setter(event.target.value as number);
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
            Candidate Comparison
          </Typography>
          <Typography color="text.secondary">
            Compare top applicants side-by-side to prioritize interviews and hiring decisions.
          </Typography>
        </Box>
        <Button variant="contained" onClick={fetchCandidates}>
          Refresh Candidates
        </Button>
      </Box>

      {candidates.length === 0 ? (
        <Box sx={{ textAlign: 'center', py: 8 }}>
          <Typography>No candidates are available for comparison yet.</Typography>
          <Button variant="contained" sx={{ mt: 2 }} onClick={() => router.push('/employer/jobs')}>
            Post a New Role
          </Button>
        </Box>
      ) : (
        <Box sx={{ display: 'grid', gap: 3 }}>
          <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: '1fr 1fr' }, gap: 2 }}>
            <FormControl fullWidth>
              <InputLabel id="candidate-a-label">Candidate A</InputLabel>
              <Select
                labelId="candidate-a-label"
                value={selectedA ?? ''}
                label="Candidate A"
                onChange={(event) => handleSelection(setSelectedA)(event)}
              >
                {candidates.map((candidate) => (
                  <MenuItem key={candidate.application_id} value={candidate.application_id}>
                    {candidate.seeker_name} — {candidate.job_title}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>

            <FormControl fullWidth>
              <InputLabel id="candidate-b-label">Candidate B</InputLabel>
              <Select
                labelId="candidate-b-label"
                value={selectedB ?? ''}
                label="Candidate B"
                onChange={(event) => handleSelection(setSelectedB)(event)}
              >
                {candidates.map((candidate) => (
                  <MenuItem key={candidate.application_id} value={candidate.application_id}>
                    {candidate.seeker_name} — {candidate.job_title}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>
          </Box>

          <Box sx={{ display: 'grid', gap: 2, gridTemplateColumns: { xs: '1fr', md: '1fr 1fr' } }}>
            {[candidateA, candidateB].map((candidate, index) => (
              <Card key={index} sx={{ minHeight: 260 }}>
                <CardContent>
                  {candidate ? (
                    <>
                      <Typography variant="h6" sx={{ fontWeight: 700, mb: 1 }}>
                        {candidate.seeker_name}
                      </Typography>
                      <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
                        {candidate.seeker_email}
                      </Typography>
                      <Typography variant="body2" sx={{ mb: 1 }}>
                        <strong>Job:</strong> {candidate.job_title}
                      </Typography>
                      <Typography variant="body2" sx={{ mb: 1 }}>
                        <strong>Match:</strong> {candidate.match_score !== null ? `${candidate.match_score.toFixed(0)}%` : 'Pending'}
                      </Typography>
                      <Typography variant="body2" sx={{ mb: 1 }}>
                        <strong>Status:</strong> {candidate.status}
                      </Typography>
                      <Typography variant="body2" sx={{ mb: 1 }}>
                        <strong>Applied:</strong> <ClientDate iso={candidate.applied_at} format="date" />
                      </Typography>
                      <Typography variant="body2" color="text.secondary" sx={{ mt: 2 }}>
                        {candidate.skills.length > 0 ? `Skills: ${candidate.skills.join(', ')}` : 'No skills listed yet.'}
                      </Typography>
                    </>
                  ) : (
                    <Typography color="text.secondary">Select a candidate to compare.</Typography>
                  )}
                </CardContent>
              </Card>
            ))}
          </Box>

          {candidateA && candidateB && (
            <Box sx={{ p: 3, bgcolor: 'background.paper', borderRadius: 2, boxShadow: 1 }}>
              <Typography variant="h6" sx={{ fontWeight: 700, mb: 2 }}>
                Comparison Summary
              </Typography>
              <Typography sx={{ mb: 1 }}>
                <strong>{candidateA.seeker_name}</strong> is applied to <strong>{candidateA.job_title}</strong> and scored{' '}
                <strong>{candidateA.match_score !== null ? `${candidateA.match_score.toFixed(0)}%` : 'Pending'}</strong>.
              </Typography>
              <Typography>
                <strong>{candidateB.seeker_name}</strong> is applied to <strong>{candidateB.job_title}</strong> and scored{' '}
                <strong>{candidateB.match_score !== null ? `${candidateB.match_score.toFixed(0)}%` : 'Pending'}</strong>.
              </Typography>
            </Box>
          )}
        </Box>
      )}
    </>
  );
}
