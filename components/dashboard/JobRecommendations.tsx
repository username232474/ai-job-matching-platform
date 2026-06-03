'use client';

import { useEffect, useState } from 'react';
import {
  Paper,
  Typography,
  Box,
  CircularProgress,
  Chip,
  Card,
  CardActionArea,
  CardContent,
} from '@mui/material';
import AutoAwesomeIcon from '@mui/icons-material/AutoAwesome';
import { useRouter } from 'next/navigation';
import { fetchJobRecommendations } from '@/lib/api/recommendations';
import type { JobRecommendation } from '@/lib/types/jobs';
import { MatchScoreDisplay } from '@/components/jobs/MatchScoreDisplay';

export function JobRecommendations() {
  const router = useRouter();
  const [items, setItems] = useState<JobRecommendation[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchJobRecommendations()
      .then(setItems)
      .catch(() => setItems([]))
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <Paper sx={{ p: 3, textAlign: 'center' }}>
        <CircularProgress size={32} />
      </Paper>
    );
  }

  const top = items.slice(0, 5);

  return (
    <Paper sx={{ p: 3, border: '1px solid', borderColor: 'divider' }}>
      <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 2, gap: 1, flexWrap: 'wrap' }}>
        <Typography variant="h6" sx={{ fontWeight: 700 }}>
          AI job recommendations
        </Typography>
        <Chip
          size="small"
          icon={<AutoAwesomeIcon />}
          label="Explainable matching"
          color="primary"
          variant="outlined"
        />
      </Box>
      <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.5 }}>
        {top.map(({ job, matchScore, reason, explanation }) => (
          <Card key={job.id} variant="outlined" sx={{ borderRadius: 2 }}>
            <CardActionArea onClick={() => router.push(`/jobs/${job.id}`)}>
              <CardContent sx={{ py: 2 }}>
                <Box
                  sx={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    gap: 2,
                    flexWrap: 'wrap',
                    alignItems: 'flex-start',
                  }}
                >
                  <Box sx={{ flex: 1, minWidth: 200 }}>
                    <Typography variant="subtitle1" sx={{ fontWeight: 700 }}>
                      {job.title}
                    </Typography>
                    <Typography variant="body2" color="text.secondary">
                      {job.companyName} · {job.location || 'Remote'}
                    </Typography>
                    <Typography variant="caption" color="primary.main" sx={{ display: 'block', mt: 0.5 }}>
                      {reason ?? explanation?.primaryReason ?? 'Semantic + behavioral match'}
                    </Typography>
                  </Box>
                  <MatchScoreDisplay score={matchScore} size="small" showLabel={false} />
                </Box>
              </CardContent>
            </CardActionArea>
          </Card>
        ))}
      </Box>
      {top.length === 0 && (
        <Typography color="text.secondary">
          Run <strong>npm run setup:demo</strong> or add skills to your profile, then refresh.
        </Typography>
      )}
    </Paper>
  );
}
