'use client';

import { useEffect, useState } from 'react';
import {
  Paper,
  Typography,
  Box,
  Skeleton,
  Chip,
  Card,
  CardActionArea,
  CardContent,
  Button,
} from '@mui/material';
import AutoAwesomeIcon from '@mui/icons-material/AutoAwesome';
import { useRouter } from 'next/navigation';
import { fetchJobRecommendations } from '@frontend/lib/api/recommendations';
import type { JobRecommendation } from '@shared/types/jobs';
import { MatchScoreDisplay } from '@/components/jobs/MatchScoreDisplay';
import Alert from '@mui/material/Alert';

function JobCardSkeleton() {
  return (
    <Card variant="outlined" sx={{ borderRadius: 2 }}>
      <CardContent sx={{ py: 2 }}>
        <Box sx={{ display: 'flex', justifyContent: 'space-between', gap: 2, alignItems: 'flex-start' }}>
          <Box sx={{ flex: 1 }}>
            <Skeleton variant="text" width="65%" height={24} />
            <Skeleton variant="text" width="45%" height={20} sx={{ mt: 0.5 }} />
            <Skeleton variant="text" width="55%" height={18} sx={{ mt: 0.5 }} />
          </Box>
          <Skeleton variant="circular" width={48} height={48} />
        </Box>
      </CardContent>
    </Card>
  );
}

export function JobRecommendations() {
  const router = useRouter();
  const [items, setItems] = useState<JobRecommendation[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  useEffect(() => {
    fetchJobRecommendations()
      .then(({ recommendations, error }) => {
        setItems(recommendations);
        setLoadError(error ?? null);
      })
      .catch(() => {
        setItems([]);
        setLoadError('Failed to load jobs. Please refresh the page.');
      })
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <Paper sx={{ p: 3, border: '1px solid', borderColor: 'divider' }}>
        <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 2, gap: 1 }}>
          <Skeleton variant="text" width={200} height={32} />
          <Skeleton variant="rounded" width={140} height={24} sx={{ borderRadius: 4 }} />
        </Box>
        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.5 }}>
          <JobCardSkeleton />
          <JobCardSkeleton />
          <JobCardSkeleton />
        </Box>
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
      {loadError && (
        <Alert severity="warning" sx={{ mb: 2, borderRadius: 2 }}>
          {loadError}
        </Alert>
      )}
      <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.5 }}>
        {top.map((item) => {
          // API returns flat { id, title, company, location, matchScore }
          // or nested { job: { id, title, ... }, matchScore, reason, explanation }
          const id = (item as { id?: string }).id ?? item.job?.id ?? '';
          const title = (item as { title?: string }).title ?? item.job?.title ?? 'Unknown role';
          const company = (item as { company?: string }).company ?? item.job?.companyName ?? 'Unknown company';
          const location = (item as { location?: string }).location ?? item.job?.location ?? 'Ethiopia';
          const score = item.matchScore ?? 0;
          const reason = item.reason ?? item.explanation?.primaryReason ?? 'Semantic + behavioral match';
          return (
            <Card key={id} variant="outlined" sx={{ borderRadius: 2 }}>
              <CardActionArea onClick={() => router.push(`/jobs/${id}`)}>
                <CardContent sx={{ py: 2 }}>
                  <Box sx={{ display: 'flex', justifyContent: 'space-between', gap: 2, flexWrap: 'wrap', alignItems: 'flex-start' }}>
                    <Box sx={{ flex: 1, minWidth: 200 }}>
                      <Typography variant="subtitle1" sx={{ fontWeight: 700 }}>{title}</Typography>
                      <Typography variant="body2" color="text.secondary">{company} · {location}</Typography>
                      <Typography variant="caption" color="primary.main" sx={{ display: 'block', mt: 0.5 }}>{reason}</Typography>
                    </Box>
                    <MatchScoreDisplay score={score} size="small" showLabel={false} />
                  </Box>
                </CardContent>
              </CardActionArea>
            </Card>
          );
        })}
      </Box>
      {top.length === 0 && !loadError && (
        <Box sx={{ textAlign: 'center', py: 4 }}>
          <Typography variant="body1" sx={{ fontWeight: 600, color: '#44403C', mb: 1 }}>
            No job matches yet
          </Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
            Employers haven't posted jobs yet, or your profile needs more skills for AI to match you.
            Check back soon, or browse all open positions.
          </Typography>
          <Button
            variant="outlined"
            size="small"
            onClick={() => router.push('/jobs')}
            sx={{ borderRadius: 2 }}
          >
            Browse all jobs
          </Button>
        </Box>
      )}
    </Paper>
  );
}
