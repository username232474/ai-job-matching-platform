'use client';

import { useEffect, useState } from 'react';
import { Box, Paper, Typography, Alert, CircularProgress, List, ListItem, ListItemText } from '@mui/material';
import { MatchScoreDisplay } from '@/components/jobs/MatchScoreDisplay';
import MatchScore from '@/components/matching/MatchScore';

interface SkillGapAnalysis {
  missingSkills: string[];
  partialSkills: string[];
  strongSkills: string[];
  overallMatchScore: number;
  recommendations: string[];
}

interface Props {
  jobId: string;
  /** Hide when user is not a job seeker */
  enabled?: boolean;
}

export function JobMatchInsights({ jobId, enabled = true }: Props) {
  const [loading, setLoading] = useState(true);
  const [matchScore, setMatchScore] = useState<number | null>(null);
  const [analysis, setAnalysis] = useState<SkillGapAnalysis | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!enabled || !jobId) {
      setLoading(false);
      return;
    }

    let cancelled = false;

    async function load() {
      setLoading(true);
      setError('');
      try {
        const [scoreRes, gapRes] = await Promise.all([
          fetch(`/api/matching/score?jobId=${encodeURIComponent(jobId)}`, { credentials: 'include' }),
          fetch(`/api/skill-gap?jobId=${encodeURIComponent(jobId)}`, { credentials: 'include' }),
        ]);

        if (cancelled) return;

        if (scoreRes.ok) {
          const scoreData = await scoreRes.json();
          setMatchScore(scoreData.matchScore ?? null);
        }

        if (gapRes.ok) {
          const gapData = await gapRes.json();
          setAnalysis(gapData.analysis ?? null);
        } else if (scoreRes.status === 403) {
          setError('');
        }
      } catch {
        if (!cancelled) setError('Could not load AI match insights.');
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    load();
    return () => {
      cancelled = true;
    };
  }, [jobId, enabled]);

  if (!enabled) return null;

  if (loading) {
    return (
      <Paper sx={{ p: 3, borderRadius: 3, textAlign: 'center' }}>
        <CircularProgress size={32} />
        <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
          Analyzing your fit for this role…
        </Typography>
      </Paper>
    );
  }

  if (error) {
    return (
      <Alert severity="warning" sx={{ borderRadius: 2 }}>
        {error}
      </Alert>
    );
  }

  const displayScore = (() => {
    const skillScore = analysis ? Math.round(analysis.overallMatchScore * 100) : null;
    if (skillScore != null && matchScore != null) {
      // Blend: 60% skill-overlap (explainable) + 40% semantic embedding
      return Math.round(skillScore * 0.6 + matchScore * 0.4);
    }
    // Use whichever is available
    return skillScore ?? matchScore ?? null;
  })();

  if (displayScore == null && !analysis) {
    return (
      <Alert severity="info" sx={{ borderRadius: 2 }}>
        Add skills to your profile to see AI match insights for this job.
      </Alert>
    );
  }

  const matched = analysis?.strongSkills ?? [];
  const missing = analysis?.missingSkills ?? [];

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
      <Paper sx={{ p: 3, borderRadius: 3, boxShadow: 2 }}>
        <Typography variant="h6" sx={{ fontWeight: 700, mb: 2 }}>
          AI match insights
        </Typography>
        <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
          Hybrid scoring: semantic similarity, keyword overlap, and your activity on the platform.
        </Typography>
        {displayScore != null && (
          <MatchScoreDisplay score={displayScore} size="large" />
        )}
      </Paper>

      {(matched.length > 0 || missing.length > 0) && (
        <Paper sx={{ p: 3, borderRadius: 3, boxShadow: 2 }}>
          <MatchScore
            score={displayScore ?? 0}
            matched={matched}
            missing={missing}
            loading={false}
          />
        </Paper>
      )}

      {analysis?.recommendations && analysis.recommendations.length > 0 && (
        <Paper sx={{ p: 3, borderRadius: 3, boxShadow: 2 }}>
          <Typography variant="subtitle1" sx={{ fontWeight: 600, mb: 1 }}>
            How to improve your fit
          </Typography>
          <List dense disablePadding>
            {analysis.recommendations.map((tip, i) => (
              <ListItem key={i} disableGutters>
                <ListItemText primary={tip} />
              </ListItem>
            ))}
          </List>
        </Paper>
      )}
    </Box>
  );
}
