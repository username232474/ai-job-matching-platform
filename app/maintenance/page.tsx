'use client';

import { Box, Typography, Button, Paper } from '@mui/material';
import BuildIcon from '@mui/icons-material/Build';

export default function MaintenancePage() {
  return (
    <Box sx={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', bgcolor: '#f8fafc', p: 3 }}>
      <Paper sx={{ p: 6, maxWidth: 480, textAlign: 'center', borderRadius: 4, boxShadow: 4 }}>
        <Box sx={{ mb: 3, display: 'flex', justifyContent: 'center' }}>
          <Box sx={{ bgcolor: '#fef3c7', borderRadius: '50%', p: 2.5 }}>
            <BuildIcon sx={{ fontSize: 48, color: '#f59e0b' }} />
          </Box>
        </Box>
        <Typography variant="h4" sx={{ fontWeight: 800, mb: 1.5, color: '#1e293b' }}>
          Under Maintenance
        </Typography>
        <Typography color="text.secondary" sx={{ mb: 3, lineHeight: 1.7 }}>
          We&apos;re making some improvements to give you a better experience.
          We&apos;ll be back shortly.
        </Typography>
        <Typography variant="caption" color="text.secondary">
          Contact: <a href="mailto:ayenadistemesgen630@gmail.com" style={{ color: '#0369a1' }}>ayenadistemesgen630@gmail.com</a>
        </Typography>
      </Paper>
    </Box>
  );
}
