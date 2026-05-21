'use client';

import { useEffect, useState } from 'react';
import {
  Paper,
  Typography,
  List,
  ListItem,
  ListItemButton,
  ListItemText,
  Box,
  CircularProgress,
} from '@mui/material';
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

  return (
    <Paper sx={{ p: 3 }}>
      <Typography variant="h6" gutterBottom>
        Top 5 recommended jobs today
      </Typography>
      <List disablePadding>
        {items.map(({ job, matchScore, reason }) => (
          <ListItem key={job.id} disablePadding sx={{ mb: 1 }}>
            <ListItemButton
              onClick={() => router.push(`/jobs/${job.id}`)}
              sx={{
                border: 1,
                borderColor: 'divider',
                borderRadius: 1,
                flexDirection: 'column',
                alignItems: 'stretch',
              }}
            >
              <Box
                sx={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  width: '100%',
                  gap: 2,
                  flexWrap: 'wrap',
                }}
              >
                <ListItemText
                  primary={job.title}
                  secondary={`${job.companyName} · ${reason ?? 'AI match'}`}
                />
                <MatchScoreDisplay score={matchScore} size="small" showLabel={false} />
              </Box>
            </ListItemButton>
          </ListItem>
        ))}
      </List>
      {items.length === 0 && (
        <Typography color="text.secondary">
          Add skills to your profile to get personalized recommendations.
        </Typography>
      )}
    </Paper>
  );
}
