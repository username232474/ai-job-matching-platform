'use client';
import { Box, Container, Grid, Typography } from '@mui/material';
import WorkIcon from '@mui/icons-material/Work';
import { useRouter } from 'next/navigation';
import { BRAND_PRIMARY, NEUTRAL_900, NEUTRAL_700 } from '@frontend/lib/theme/brand';

export function LandingFooter() {
  const router = useRouter();
  return (
    <Box sx={{ bgcolor: NEUTRAL_900, color: 'white', py: 6 }}>
      <Container maxWidth="lg">
        <Grid container spacing={4}>
          <Grid size={{ xs: 12, md: 4 }}>
            <Box sx={{ display: 'flex', alignItems: 'center', mb: 2 }}>
              <WorkIcon sx={{ fontSize: 28, color: BRAND_PRIMARY, mr: 1 }} />
              <Typography variant="h6" sx={{ fontWeight: 800 }}>TalentIQ</Typography>
            </Box>
            <Typography variant="body2" sx={{ color: '#A8A29E', mb: 2 }}>
              The intelligent way to find your perfect career match.
            </Typography>
          </Grid>
          <Grid size={{ xs: 6, md: 2 }}>
            <Typography variant="subtitle2" sx={{ fontWeight: 600, mb: 2 }}>For Job Seekers</Typography>
            <Typography variant="body2" sx={{ color: '#A8A29E', mb: 1, cursor: 'pointer' }} onClick={() => router.push('/jobs')}>
              Browse Jobs
            </Typography>
            <Typography variant="body2" sx={{ color: '#A8A29E', mb: 1, cursor: 'pointer' }} onClick={() => router.push('/login')}>
              Sign Up Free
            </Typography>
          </Grid>
          <Grid size={{ xs: 6, md: 2 }}>
            <Typography variant="subtitle2" sx={{ fontWeight: 600, mb: 2 }}>For Employers</Typography>
            <Typography variant="body2" sx={{ color: '#A8A29E', mb: 1, cursor: 'pointer' }} onClick={() => router.push('/jobs/create')}>
              Post a Job
            </Typography>
            <Typography variant="body2" sx={{ color: '#A8A29E', mb: 1, cursor: 'pointer' }} onClick={() => router.push('/employer/dashboard')}>
              Employer Dashboard
            </Typography>
          </Grid>
          <Grid size={{ xs: 6, md: 2 }}>
            <Typography variant="subtitle2" sx={{ fontWeight: 600, mb: 2 }}>Company</Typography>
            <Typography variant="body2" sx={{ color: '#A8A29E', mb: 1, cursor: 'pointer' }} onClick={() => router.push('/about')}>About</Typography>
            <Typography variant="body2" sx={{ color: '#A8A29E', mb: 1, cursor: 'pointer' }} onClick={() => router.push('/contact')}>Contact</Typography>
          </Grid>
        </Grid>
        <Box sx={{ borderTop: `1px solid ${NEUTRAL_700}`, mt: 4, pt: 4, textAlign: 'center' }}>
          <Typography variant="body2" sx={{ color: '#A8A29E' }}>
            © {new Date().getFullYear()} TalentIQ. All rights reserved.
          </Typography>
        </Box>
      </Container>
    </Box>
  );
}
