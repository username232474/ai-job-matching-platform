'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  Paper,
  Typography,
  Box,
  Button,
  CircularProgress,
  List,
  ListItem,
  ListItemText,
  Divider,
} from '@mui/material';
import { ApplicationStatus } from '@/components/applications/ApplicationStatus';
import { fetchMyApplications } from '@frontend/lib/api/applications';

function StatBox({ label, value }: { label: string; value: number }) {
  return (
    <Box
      sx={{
        flex: 1,
        textAlign: 'center',
        p: 1.5,
        borderRadius: 1,
        bgcolor: 'action.hover',
      }}
    >
      <Typography variant="h4">{value}</Typography>
      <Typography variant="caption" color="text.secondary">
        {label}
      </Typography>
    </Box>
  );
}

export function ApplicationsTracker() {
  const router = useRouter();
  const [stats, setStats] = useState({ total: 0, pending: 0, shortlisted: 0 });
  const [recent, setRecent] = useState<Awaited<ReturnType<typeof fetchMyApplications>>['recent']>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    fetchMyApplications()
      .then((data) => {
        setStats(data.stats);
        setRecent(data.recent);
      })
      .catch(() => setError('Could not load applications'))
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <Paper sx={{ p: 3, textAlign: 'center' }}>
        <CircularProgress size={28} />
      </Paper>
    );
  }

  if (error) {
    return (
      <Paper sx={{ p: 3 }}>
        <Typography color="text.secondary" variant="body2">{error}</Typography>
      </Paper>
    );
  }

  return (
    <Paper sx={{ p: 3, height: '100%' }}>
      <Typography variant="h6" gutterBottom>
        My Applications
      </Typography>

      <Box sx={{ display: 'flex', gap: 1, mb: 2 }}>
        <StatBox label="Total" value={stats.total} />
        <StatBox label="Pending" value={stats.pending} />
        <StatBox label="Shortlisted" value={stats.shortlisted} />
      </Box>

      {stats.total === 0 ? (
        <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
          No applications yet. Browse jobs and apply to get started.
        </Typography>
      ) : (
        <List dense disablePadding sx={{ mb: 2 }}>
          {recent.slice(0, 3).map((app, i) => (
            <Box key={app.id}>
              {i > 0 && <Divider />}
              <ListItem disableGutters sx={{ py: 1 }}>
                <ListItemText
                  primary={app.job.title}
                  secondary={app.job.companyName}
                  slotProps={{
                    primary: { variant: 'body2', sx: { fontWeight: 600 } },
                    secondary: { variant: 'caption' },
                  }}
                />
                <ApplicationStatus status={app.status} />
              </ListItem>
            </Box>
          ))}
        </List>
      )}

      <Button
        variant="outlined"
        size="small"
        fullWidth
        onClick={() => router.push('/applications')}
      >
        View all applications
      </Button>
    </Paper>
  );
}
