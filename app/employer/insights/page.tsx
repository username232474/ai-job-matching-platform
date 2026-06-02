'use client';

import { useEffect, useState } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { useRouter } from 'next/navigation';
import {
  Box,
  Button,
  Card,
  CardContent,
  CircularProgress,
  Container,
  Paper,
  Typography,
} from '@mui/material';

interface RecommendationRow {
  seeker_name: string;
  seeker_email: string;
  job_title: string;
  job_location: string;
  score: number;
  matched_skills: string[];
  missing_skills: string[];
}

export default function EmployerInsightsPage() {
  const { user, loading: authLoading } = useAuth();
  const router = useRouter();
  const [recommendations, setRecommendations] = useState<RecommendationRow[]>([]);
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
      fetchRecommendations();
    }
  }, [user, authLoading]);

  const fetchRecommendations = async () => {
    setLoading(true);
    const res = await fetch('/api/employer/recommendations');
    if (!res.ok) {
      setLoading(false);
      return;
    }
    const data = await res.json();
    setRecommendations(data.recommendations || []);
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
            Hiring Recommendations
          </Typography>
          <Typography color="text.secondary">See ranked candidate suggestions and explainable match signals for your open jobs.</Typography>
        </Box>
        <Button variant="contained" onClick={fetchRecommendations}>
          Refresh Recommendations
        </Button>
      </Box>

      <Box sx={{ display: 'grid', gap: 3, gridTemplateColumns: { xs: '1fr', md: 'repeat(2, minmax(0, 1fr))' } }}>
        {recommendations.map((item, index) => (
          <Card key={`${item.seeker_email}-${index}`} sx={{ minHeight: 250, display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
            <CardContent>
              <Typography variant="subtitle2" color="text.secondary" gutterBottom>
                Job: {item.job_title}
              </Typography>
              <Typography variant="h6" sx={{ fontWeight: 700, mb: 1 }}>{item.seeker_name}</Typography>
              <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>{item.seeker_email}</Typography>
              <Typography variant="body2" sx={{ mb: 1 }}>
                Score: <strong>{item.score.toFixed(0)}%</strong>
              </Typography>
              <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
                Matched skills: {item.matched_skills.slice(0, 4).join(', ') || 'None'}
              </Typography>
              <Typography variant="body2" color="text.secondary">
                Missing skills: {item.missing_skills.slice(0, 4).join(', ') || 'None'}
              </Typography>
            </CardContent>
            <Box sx={{ p: 2, pt: 0 }}>
              <Button variant="outlined" fullWidth onClick={() => router.push('/employer/pipeline')}>
                View in Pipeline
              </Button>
            </Box>
          </Card>
        ))}
      </Box>
    </>
  );
}
