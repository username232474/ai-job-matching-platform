'use client';

import { useEffect, useState } from 'react';
import {
  Paper,
  Typography,
  List,
  ListItem,
  ListItemText,
  ListItemButton,
  Box,
  CircularProgress,
  Alert,
} from '@mui/material';
import { useRouter } from 'next/navigation';
import { fetchJobRecommendations } from '@/lib/api/recommendations';
import type { JobRecommendation } from '@/lib/types/jobs';
import { MatchScoreDisplay } from '@/components/jobs/MatchScoreDisplay';

export function JobRecommendations() {
  const router = useRouter();
  const [items, setItems] = useState<JobRecommendation[]>([]);
  const [loading, setLoading] = useState(true);
  const [usingMock, setUsingMock] = useState(false);

  useEffect(() => {
    (async () => {
      try {
        const res = await fetch('/api/recommendations/jobs', { credentials: 'include' });
        setUsingMock(!res.ok);
        const data = await fetchJobRecommendations();
        setItems(data);
      } catch {
        setUsingMock(true);
        const data = await fetchJobRecommendations();
        setItems(data);
      } finally {
        setLoading(false);
      }
    })();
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
        Recommended for you
      </Typography>
      {usingMock && (
        <Alert severity="info" sx={{ mb: 2 }}>
          Showing sample recommendations until Abebech&apos;s API is connected.
        </Alert>
      )}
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
                  secondary={`${job.companyName} · ${reason ?? 'Based on your profile'}`}
                />
                <MatchScoreDisplay score={matchScore} size="small" showLabel={false} />
              </Box>
            </ListItemButton>
          </ListItem>
        ))}
      </List>
      {items.length === 0 && (
        <Typography color="text.secondary">No recommendations yet. Complete your profile.</Typography>
      )}
    </Paper>
  );
}
