'use client';

import { useEffect, useState } from 'react';
import { useRouter, useParams } from 'next/navigation';
import {
  Typography,
  Box,
  Paper,
  Chip,
  Button,
  Grid,
  CircularProgress,
  Alert,
  Divider,
} from '@mui/material';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import { useAuth } from '@/contexts/AuthContext';
import { AppShell } from '@/components/layout/AppShell';
import { MatchScoreDisplay } from '@/components/jobs/MatchScoreDisplay';
import { SkillGapChart } from '@/components/jobs/SkillGapChart';
import { fetchJobById } from '@/lib/api/jobs';
import { fetchMatchScore, fetchSkillGap } from '@/lib/api/matching';
import type { Job, SkillGapReport } from '@/lib/types/jobs';

export default function JobDetailPage() {
  const { user, loading: authLoading } = useAuth();
  const router = useRouter();
  const params = useParams();
  const id = Number(params.id);

  const [job, setJob] = useState<Job | null>(null);
  const [matchScore, setMatchScore] = useState<number | null>(null);
  const [skillGap, setSkillGap] = useState<SkillGapReport | null>(null);
  const [loading, setLoading] = useState(true);
  const [usingMock, setUsingMock] = useState(false);

  useEffect(() => {
    if (!authLoading && !user) router.push('/login');
  }, [user, authLoading, router]);

  useEffect(() => {
    if (!user || Number.isNaN(id)) return;

    (async () => {
      setLoading(true);
      try {
        const jobRes = await fetch(`/api/jobs/${id}`, { credentials: 'include' });
        setUsingMock(!jobRes.ok);
        const j = await fetchJobById(id);
        if (!j) {
          setJob(null);
          return;
        }
        setJob(j);
        const score = await fetchMatchScore(id);
        setMatchScore(score);
        const gap = await fetchSkillGap(id);
        setSkillGap(gap);
      } catch {
        setUsingMock(true);
        const j = await fetchJobById(id);
        setJob(j);
        if (j) {
          setMatchScore(await fetchMatchScore(id));
          setSkillGap(await fetchSkillGap(id));
        }
      } finally {
        setLoading(false);
      }
    })();
  }, [user, id]);

  if (authLoading || !user) return null;

  if (loading) {
    return (
      <AppShell>
        <Box sx={{ textAlign: 'center', py: 8 }}>
          <CircularProgress />
        </Box>
      </AppShell>
    );
  }

  if (!job) {
    return (
      <AppShell>
        <Alert severity="error">Job not found.</Alert>
        <Button startIcon={<ArrowBackIcon />} onClick={() => router.push('/jobs')} sx={{ mt: 2 }}>
          Back to jobs
        </Button>
      </AppShell>
    );
  }

  return (
    <AppShell maxWidth="lg">
      <Button startIcon={<ArrowBackIcon />} onClick={() => router.push('/jobs')} sx={{ mb: 2 }}>
        Back to jobs
      </Button>

      {usingMock && (
        <Alert severity="info" sx={{ mb: 2 }}>
          Match &amp; skill gap use sample data until <code>/api/matching/*</code> is live.
        </Alert>
      )}

      <Grid container spacing={3}>
        <Grid size={{ xs: 12, md: 8 }}>
          <Paper sx={{ p: 3 }}>
            <Typography variant="h4" gutterBottom>
              {job.title}
            </Typography>
            <Typography variant="h6" color="primary" gutterBottom>
              {job.companyName}
            </Typography>
            <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
              {job.location} · {job.jobType} · {job.experienceLevel}
            </Typography>
            {job.salaryMin != null && (
              <Typography variant="body1" sx={{ mb: 2 }}>
                {job.salaryMin.toLocaleString()} – {job.salaryMax?.toLocaleString()} ETB
              </Typography>
            )}
            <Divider sx={{ my: 2 }} />
            <Typography variant="body1" sx={{ whiteSpace: 'pre-wrap' }}>
              {job.description}
            </Typography>
            <Box sx={{ mt: 2, display: 'flex', flexWrap: 'wrap', gap: 1 }}>
              {job.skills.map((s) => (
                <Chip
                  key={s.id}
                  label={`${s.name} (${s.importance})`}
                  color={s.importance === 'must-have' ? 'primary' : 'default'}
                  variant="outlined"
                />
              ))}
            </Box>
            {user.role === 'job_seeker' && (
              <Button variant="contained" sx={{ mt: 3 }} disabled>
                Apply (coming with applications module)
              </Button>
            )}
          </Paper>
        </Grid>
        <Grid size={{ xs: 12, md: 4 }}>
          {matchScore != null && (
            <Box sx={{ mb: 2 }}>
              <MatchScoreDisplay score={matchScore} size="large" />
            </Box>
          )}
        </Grid>
        {skillGap && user.role === 'job_seeker' && (
          <Grid size={{ xs: 12 }}>
            <SkillGapChart report={skillGap} />
          </Grid>
        )}
      </Grid>
    </AppShell>
  );
}
