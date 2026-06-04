'use client';

import { Card, CardContent, Box, Typography } from '@mui/material';
import type { ReactNode } from 'react';

export function StatCard({
  icon,
  value,
  label,
  hint,
  accent = '#4f46e5',
}: {
  icon: ReactNode;
  value: string | number;
  label: string;
  hint?: string;
  accent?: string;
}) {
  return (
    <Card
      sx={{
        height: '100%',
        border: '1px solid',
        borderColor: 'divider',
        transition: 'transform 0.2s, box-shadow 0.2s',
        '&:hover': {
          transform: 'translateY(-2px)',
          boxShadow: '0 12px 24px -8px rgba(15, 23, 42, 0.12)',
        },
      }}
    >
      <CardContent sx={{ p: 2.5 }}>
        <Box
          sx={{
            width: 48,
            height: 48,
            borderRadius: 2,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            bgcolor: `${accent}14`,
            color: accent,
            mb: 1.5,
          }}
        >
          {icon}
        </Box>
        <Typography variant="h4" sx={{ fontWeight: 800, lineHeight: 1.1 }}>
          {value}
        </Typography>
        <Typography variant="body2" color="text.secondary" sx={{ fontWeight: 600, mt: 0.5 }}>
          {label}
        </Typography>
        {hint && (
          <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 0.5 }}>
            {hint}
          </Typography>
        )}
      </CardContent>
    </Card>
  );
}
