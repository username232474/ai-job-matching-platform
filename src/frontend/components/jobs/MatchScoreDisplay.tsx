'use client';

import { Box, Typography, LinearProgress, Chip } from '@mui/material';

function scoreColor(score: number): 'success' | 'warning' | 'error' {
  if (score >= 80) return 'success';
  if (score >= 60) return 'warning';
  return 'error';
}

function scoreLabel(score: number): string {
  if (score >= 85) return 'Excellent match';
  if (score >= 70) return 'Good match';
  if (score >= 50) return 'Fair match';
  return 'Low match';
}

export function MatchScoreDisplay({
  score,
  size = 'medium',
  showLabel = true,
}: {
  score: number;
  size?: 'small' | 'medium' | 'large';
  showLabel?: boolean;
}) {
  const clamped = Math.min(100, Math.max(0, Math.round(score)));
  const color = scoreColor(clamped);
  const isLarge = size === 'large';

  return (
    <Box
      sx={{
        p: isLarge ? 2.5 : 1.5,
        borderRadius: 2,
        bgcolor: 'action.hover',
        minWidth: isLarge ? 220 : 160,
      }}
    >
      <Box sx={{ display: 'flex', alignItems: 'baseline', gap: 1, mb: 1 }}>
        <Typography
          variant={isLarge ? 'h3' : size === 'small' ? 'h6' : 'h4'}
          sx={{ fontWeight: 700, color: `${color}.main` }}
        >
          {clamped}%
        </Typography>
        {showLabel && (
          <Chip label={scoreLabel(clamped)} size="small" color={color} variant="outlined" />
        )}
      </Box>
      <LinearProgress
        variant="determinate"
        value={clamped}
        color={color}
        sx={{ height: isLarge ? 10 : 6, borderRadius: 4 }}
      />
      {showLabel && (
        <Typography variant="caption" color="text.secondary" sx={{ mt: 0.5, display: 'block' }}>
          AI match score
        </Typography>
      )}
    </Box>
  );
}
