'use client';

import { Box, Typography, Paper, Button, Chip } from '@mui/material';
import SchoolIcon from '@mui/icons-material/School';
import LinkIcon from '@mui/icons-material/Link';

interface Props {
  gap: any;
  loading?: boolean;
}

export default function SkillGapChart({ gap, loading }: Props) {
  if (loading) return <Typography>Analyzing...</Typography>;
  if (!gap) return <Typography>Login to see skill gap analysis</Typography>;

  return (
    <Box>
      <Chip label={`${gap.score}% Match`} color={gap.score >= 70 ? 'success' : 'warning'} sx={{ mb: 2 }} />
      
      {gap.missing?.length > 0 && (
        <>
          <Typography variant="subtitle2" sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1 }}>
            <SchoolIcon /> Recommended Learning
          </Typography>
          {gap.resources?.map((item: any, idx: number) => (
            <Paper key={idx} sx={{ p: 2, mb: 2, bgcolor: '#f5f5f5' }}>
              <Typography variant="subtitle2" sx={{ fontWeight: 600 }}>{item.skill}</Typography>
              <Box sx={{ display: 'flex', gap: 1, mt: 1 }}>
                {item.courses?.map((c: any, i: number) => (
                  <Button key={i} size="small" variant="outlined" href={c.url} target="_blank" startIcon={<LinkIcon />}>
                    {c.platform}
                  </Button>
                ))}
              </Box>
            </Paper>
          ))}
        </>
      )}
    </Box>
  );
}
