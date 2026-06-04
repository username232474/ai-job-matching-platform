'use client';

import { Box, Typography, CircularProgress, Chip } from '@mui/material';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import RemoveCircleIcon from '@mui/icons-material/RemoveCircle';

interface Props {
  score: number;
  matched: string[];
  missing: string[];
  loading?: boolean;
}

export default function MatchScore({ score, matched, missing, loading }: Props) {
  if (loading) return <CircularProgress />;

  const color = score >= 70 ? '#4caf50' : score >= 50 ? '#ff9800' : '#f44336';
  const label = score >= 70 ? 'Great Match' : score >= 50 ? 'Good Match' : 'Needs Improvement';

  return (
    <Box sx={{ textAlign: 'center', p: 2 }}>
      <Box sx={{ position: 'relative', display: 'inline-flex' }}>
        <CircularProgress variant="determinate" value={score} size={120} thickness={6} sx={{ color }} />
        <Box sx={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <Typography variant="h4" sx={{ fontWeight: 'bold' }}>{score}%</Typography>
        </Box>
      </Box>
      <Typography variant="h6" sx={{ color, mt: 1 }}>{label}</Typography>
      
      <Box sx={{ mt: 2, textAlign: 'left' }}>
        {matched.length > 0 && (
          <Box sx={{ mb: 1 }}>
            <Typography variant="caption" color="success.main">✓ Matched ({matched.length})</Typography>
            <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.5, mt: 0.5 }}>
              {matched.map(s => <Chip key={s} label={s} size="small" color="success" variant="outlined" />)}
            </Box>
          </Box>
        )}
        {missing.length > 0 && (
          <Box>
            <Typography variant="caption" color="error.main">✗ Missing ({missing.length})</Typography>
            <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.5, mt: 0.5 }}>
              {missing.map(s => <Chip key={s} label={s} size="small" color="error" variant="outlined" />)}
            </Box>
          </Box>
        )}
      </Box>
    </Box>
  );
}
