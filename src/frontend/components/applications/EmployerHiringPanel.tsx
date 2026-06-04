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
  Chip,
  Divider,
} from '@mui/material';
import { fetchMyJobs } from '@frontend/lib/api/jobs';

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

export function EmployerHiringPanel() {
  const router = useRouter();
  const [data, setData] = useState<Awaited<ReturnType<typeof fetchMyJobs>> | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchMyJobs()
      .then(setData)
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <Paper sx={{ p: 3, textAlign: 'center' }}>
        <CircularProgress size={28} />
      </Paper>
    );
  }

  if (!data) return null;

  const { stats, jobs } = data;
  const topJobs = jobs.filter((j) => j.applicantCount > 0).slice(0, 4);

  return (
    <Paper sx={{ p: 3 }}>
      <Typography variant="h6" gutterBottom>
        Hiring overview
      </Typography>

      <Box sx={{ display: 'flex', gap: 1, mb: 2 }}>
        <StatBox label="Active jobs" value={stats.activeJobs} />
        <StatBox label="Applicants" value={stats.totalApplicants} />
        <StatBox label="To review" value={stats.pendingReview} />
      </Box>

      {topJobs.length === 0 ? (
        <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
          No applicants yet. Post a job to start receiving applications.
        </Typography>
      ) : (
        <List dense disablePadding sx={{ mb: 2 }}>
          {topJobs.map((job, i) => (
            <Box key={job.jobId}>
              {i > 0 && <Divider />}
              <ListItem
                disableGutters
                sx={{ py: 1, cursor: 'pointer' }}
                onClick={() => router.push(`/employer/applications/${job.jobId}`)}
              >
                <ListItemText
                  primary={job.title}
                  secondary={`${job.applicantCount} applicant${job.applicantCount !== 1 ? 's' : ''}`}
                  slotProps={{
                    primary: { variant: 'body2', sx: { fontWeight: 600 } },
                  }}
                />
                {job.newCount > 0 && (
                  <Chip label={`${job.newCount} new`} size="small" color="primary" />
                )}
              </ListItem>
            </Box>
          ))}
        </List>
      )}

      <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
        <Button variant="contained" size="small" onClick={() => router.push('/employer/jobs')}>
          Manage jobs
        </Button>
        <Button variant="outlined" size="small" onClick={() => router.push('/jobs/create')}>
          Post new job
        </Button>
      </Box>
    </Paper>
  );
}
