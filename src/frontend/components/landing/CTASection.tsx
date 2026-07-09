'use client';
import { Box, Button, Container, Typography } from '@mui/material';
import { useRouter } from 'next/navigation';

export function CTASection() {
  const router = useRouter();
  return (
    <Box sx={{ background: 'linear-gradient(135deg, #292524 0%, #1C1917 100%)', color: 'white', py: 10, textAlign: 'center' }}>
      <Container maxWidth="lg">
        <Typography variant="h3" sx={{ fontWeight: 800, mb: 2 }}>Ready to Find Your Dream Job?</Typography>
        <Typography variant="h6" sx={{ mb: 4, opacity: 0.9 }}>
          Join thousands of job seekers who found their perfect match
        </Typography>
        <Box sx={{ display: 'flex', justifyContent: 'center', flexDirection: { xs: 'column', sm: 'row' }, gap: 2 }}>
          <Button variant="contained" size="large" onClick={() => router.push('/login')}
            sx={{ bgcolor: '#fbbf24', color: '#292524', px: 4, '&:hover': { bgcolor: '#f59e0b' } }}>
            Get Started Free
          </Button>
          <Button variant="outlined" size="large" onClick={() => router.push('/jobs')}
            sx={{ borderColor: '#fbbf24', color: '#fbbf24', px: 4 }}>
            Browse Jobs
          </Button>
        </Box>
      </Container>
    </Box>
  );
}
