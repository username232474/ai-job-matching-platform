'use client';

import { Box, Chip, Typography, Tooltip } from '@mui/material';
import CheckCircleOutlineIcon from '@mui/icons-material/CheckCircleOutlined';
import WarningAmberIcon from '@mui/icons-material/WarningAmber';
import InfoOutlinedIcon from '@mui/icons-material/InfoOutlined';

export interface MatchExplanationData {
  matchScore: number;
  primaryReason?: string;
  matchingSkills?: string[];
  missingSkills?: string[];
  confidence?: 'high' | 'medium' | 'low';
}

function confidenceColor(c?: string): 'success' | 'warning' | 'default' {
  if (c === 'high') return 'success';
  if (c === 'medium') return 'warning';
  return 'default';
}

export function MatchExplanation({
  data,
  compact = false,
}: {
  data: MatchExplanationData;
  compact?: boolean;
}) {
  const score = Math.min(100, Math.max(0, Math.round(data.matchScore)));
  if (score <= 0) return null;

  const matching = (data.matchingSkills ?? []).slice(0, compact ? 2 : 4);
  const missing = (data.missingSkills ?? []).slice(0, compact ? 2 : 3);

  return (
    <Box
      sx={{
        p: compact ? 1.25 : 1.5,
        borderRadius: 2,
        bgcolor: score >= 70 ? 'success.50' : score >= 50 ? 'warning.50' : 'grey.50',
        border: '1px solid',
        borderColor: score >= 70 ? 'success.200' : score >= 50 ? 'warning.200' : 'grey.200',
      }}
    >
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 0.75 }}>
        <Typography variant="subtitle2" sx={{ fontWeight: 700, color: score >= 70 ? 'success.dark' : 'text.primary' }}>
          {score}% AI match
        </Typography>
        {data.confidence && (
          <Chip
            size="small"
            label={data.confidence}
            color={confidenceColor(data.confidence)}
            variant="outlined"
            sx={{ height: 20, fontSize: '0.65rem', textTransform: 'capitalize' }}
          />
        )}
        <Tooltip title="Score blends your profile skills, semantic similarity, and activity">
          <InfoOutlinedIcon sx={{ fontSize: 14, color: 'text.disabled', ml: 'auto' }} />
        </Tooltip>
      </Box>

      {data.primaryReason && !compact && (
        <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mb: 1 }}>
          {data.primaryReason}
        </Typography>
      )}

      {matching.length > 0 && (
        <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.5, mb: missing.length ? 0.75 : 0 }}>
          {matching.map((skill) => (
            <Chip
              key={skill}
              icon={<CheckCircleOutlineIcon sx={{ fontSize: '14px !important' }} />}
              label={skill}
              size="small"
              color="success"
              variant="outlined"
              sx={{ height: 22, fontSize: '0.65rem' }}
            />
          ))}
        </Box>
      )}

      {missing.length > 0 && (
        <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.5 }}>
          {missing.map((skill) => (
            <Chip
              key={skill}
              icon={<WarningAmberIcon sx={{ fontSize: '14px !important' }} />}
              label={skill}
              size="small"
              color="warning"
              variant="outlined"
              sx={{ height: 22, fontSize: '0.65rem' }}
            />
          ))}
          {(data.missingSkills?.length ?? 0) > missing.length && (
            <Typography variant="caption" color="text.disabled" sx={{ alignSelf: 'center', ml: 0.5 }}>
              +{(data.missingSkills?.length ?? 0) - missing.length} to develop
            </Typography>
          )}
        </Box>
      )}
    </Box>
  );
}
