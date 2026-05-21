'use client';

import { Card, CardContent, Typography, Box, Chip, Button } from '@mui/material';
import { useRouter } from 'next/navigation';
import type { Job } from '@/lib/types/jobs';
import { MatchScoreDisplay } from './MatchScoreDisplay';

function formatSalary(min: number | null, max: number | null): string {
  if (min && max) return `${min.toLocaleString()} – ${max.toLocaleString()} ETB`;
  if (min) return `From ${min.toLocaleString()} ETB`;
  if (max) return `Up to ${max.toLocaleString()} ETB`;
  return 'Salary not listed';
}

export function JobCard({ job }: { job: Job }) {
  const router = useRouter();

  return (
    <Card
      variant="outlined"
      sx={{
        mb: 2,
        transition: 'box-shadow 0.2s',
        '&:hover': { boxShadow: 4 },
      }}
    >
      <CardContent>
        <Box
          sx={{
            display: 'flex',
            flexWrap: 'wrap',
            justifyContent: 'space-between',
            gap: 2,
          }}
        >
          <Box sx={{ flex: 1, minWidth: 200 }}>
            <Typography variant="h6" component="h2">
              {job.title}
            </Typography>
            <Typography color="primary" variant="subtitle2">
              {job.companyName}
            </Typography>
            <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
              {job.location} · {job.jobType.replace('-', ' ')} · {job.experienceLevel}
            </Typography>
            <Typography variant="body2" sx={{ mt: 1 }}>
              {formatSalary(job.salaryMin, job.salaryMax)}
            </Typography>
            <Box sx={{ mt: 1.5, display: 'flex', flexWrap: 'wrap', gap: 0.5 }}>
              {job.skills.slice(0, 4).map((s) => (
                <Chip key={s.id} label={s.name} size="small" variant="outlined" />
              ))}
            </Box>
          </Box>
          {job.matchScore != null && (
            <MatchScoreDisplay score={job.matchScore} size="small" />
          )}
        </Box>
        <Button
          variant="contained"
          size="small"
          sx={{ mt: 2 }}
          onClick={() => router.push(`/jobs/${job.id}`)}
        >
          View details
        </Button>
      </CardContent>
    </Card>
  );
}
