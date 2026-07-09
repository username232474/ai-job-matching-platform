'use client';

import { useRouter } from 'next/navigation';
import {
  Box,
  Container,
  Grid,
  Typography,
  Button,
  Chip,
  Stack,
  Paper,
} from '@mui/material';
import { motion } from 'framer-motion';
import CountUp from 'react-countup';
import {
  BRAND_PRIMARY,
  BRAND_SECONDARY,
  NEUTRAL_50,
  NEUTRAL_200,
  NEUTRAL_700,
  NEUTRAL_900,
  brandGradient,
} from '@frontend/lib/theme/brand';

const heroStats = [
  { number: 95, suffix: '%', label: 'Match Accuracy' },
  { number: 3, suffix: '×', label: 'Faster Hiring' },
];

const liveActivityItems = [
  { icon: '✅', text: 'Aisha matched Backend Engineer at Safaricom', time: '2m' },
  { icon: '📨', text: 'Application viewed by Dashen Bank', time: '5m' },
  { icon: '🚀', text: 'Yonas got interview at iCog Labs', time: '12m' },
];

export function HeroSection() {
  const router = useRouter();

  return (
    <Box
      sx={{
        bgcolor: NEUTRAL_50,
        pt: { xs: 8, md: 10 },
        pb: { xs: 6, md: 8 },
        position: 'relative',
        overflow: 'hidden',
      }}
    >
      {/* Soft gradient blobs */}
      <Box
        sx={{
          position: 'absolute', top: -120, right: -120, width: 480, height: 480,
          borderRadius: '50%', background: 'radial-gradient(circle, rgba(3,105,161,0.10) 0%, transparent 70%)',
          pointerEvents: 'none',
        }}
      />
      <Box
        sx={{
          position: 'absolute', bottom: -80, left: -80, width: 360, height: 360,
          borderRadius: '50%', background: 'radial-gradient(circle, rgba(2,132,199,0.07) 0%, transparent 70%)',
          pointerEvents: 'none',
        }}
      />

      <Container maxWidth="lg" sx={{ position: 'relative', zIndex: 1 }}>
        <Grid container spacing={{ xs: 4, md: 8 }} sx={{ alignItems: 'center' }}>

          {/* Left: copy + CTAs */}
          <Grid size={{ xs: 12, md: 6 }}>
            <motion.div initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.7 }}>
              <Chip
                label="✦ AI-Powered Recruitment"
                size="small"
                sx={{
                  mb: 3, bgcolor: 'rgba(3,105,161,0.08)', color: BRAND_PRIMARY,
                  fontWeight: 700, border: '1px solid rgba(3,105,161,0.2)', letterSpacing: 0.3, fontSize: 13,
                }}
              />
              <Typography
                component="h1"
                sx={{
                  fontSize: { xs: '2.4rem', sm: '3rem', md: '3.6rem' },
                  fontWeight: 900, color: NEUTRAL_900, lineHeight: 1.15, letterSpacing: '-0.03em', mb: 2.5,
                }}
              >
                Find Work That{' '}
                <Box
                  component="span"
                  sx={{ background: brandGradient, WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}
                >
                  Actually Fits
                </Box>
              </Typography>
              <Typography sx={{ fontSize: { xs: '1rem', md: '1.1rem' }, color: NEUTRAL_700, lineHeight: 1.75, mb: 4, maxWidth: 500 }}>
                Our AI matches your skills and goals to the right opportunities — not just keywords. Get personalized job
                recommendations, track applications, and grow your career faster.
              </Typography>
              <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 2, mb: 4 }}>
                {['✓ Free for job seekers', '✓ No credit card required', '✓ AI-matched results'].map((t) => (
                  <Typography key={t} variant="body2" sx={{ color: BRAND_PRIMARY, fontWeight: 600, fontSize: 13 }}>
                    {t}
                  </Typography>
                ))}
              </Box>
              <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5}>
                <Button
                  variant="contained"
                  size="large"
                  onClick={() => router.push('/register')}
                  sx={{ px: 4, py: 1.5, fontWeight: 700, fontSize: '1rem', borderRadius: 2, boxShadow: '0 4px 20px rgba(3,105,161,0.35)' }}
                >
                  Get Started Free
                </Button>
                <Button
                  variant="outlined"
                  size="large"
                  onClick={() => router.push('/jobs')}
                  sx={{
                    px: 4, py: 1.5, fontWeight: 600, fontSize: '1rem', borderRadius: 2,
                    borderColor: NEUTRAL_200, color: NEUTRAL_700,
                    '&:hover': { borderColor: BRAND_PRIMARY, color: BRAND_PRIMARY, bgcolor: 'rgba(3,105,161,0.04)' },
                  }}
                >
                  Browse Jobs
                </Button>
              </Stack>

              {/* Hero stats row */}
              <Box
                sx={{
                  mt: 5, pt: 4, borderTop: `1px solid ${NEUTRAL_200}`,
                  display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 2,
                }}
              >
                {heroStats.map((s) => (
                  <Box key={s.label} sx={{ textAlign: 'center' }}>
                    <Typography
                      sx={{
                        fontWeight: 900, fontSize: { xs: '1.4rem', md: '1.7rem' },
                        background: brandGradient, WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent',
                        lineHeight: 1.1, letterSpacing: '-0.02em',
                      }}
                    >
                      <CountUp end={s.number} duration={2.5} suffix={s.suffix} enableScrollSpy scrollSpyOnce />
                    </Typography>
                    <Typography variant="caption" sx={{ color: '#A8A29E', fontWeight: 500, mt: 0.3, display: 'block' }}>
                      {s.label}
                    </Typography>
                  </Box>
                ))}
              </Box>
            </motion.div>
          </Grid>

          {/* Right: platform preview card */}
          <Grid size={{ xs: 12, md: 6 }} sx={{ display: { xs: 'none', md: 'block' } }}>
            <motion.div initial={{ opacity: 0, y: 32 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.8, delay: 0.2 }}>
              <motion.div animate={{ y: [0, -8, 0] }} transition={{ duration: 5, repeat: Infinity, ease: 'easeInOut' }}>
                <Paper
                  elevation={0}
                  sx={{
                    borderRadius: 4, border: `1px solid ${NEUTRAL_200}`, overflow: 'hidden',
                    boxShadow: '0 20px 60px rgba(3,105,161,0.10), 0 4px 16px rgba(0,0,0,0.06)',
                  }}
                >
                  {/* Card top bar */}
                  <Box sx={{ px: 2.5, py: 1.5, borderBottom: '1px solid #f1f5f9', bgcolor: '#fafafa', display: 'flex', alignItems: 'center', gap: 1 }}>
                    {['#ef4444', '#fbbf24', '#22c55e'].map((c) => (
                      <Box key={c} sx={{ width: 10, height: 10, borderRadius: '50%', bgcolor: c }} />
                    ))}
                    <Box sx={{ ml: 1.5, flex: 1, bgcolor: NEUTRAL_50, borderRadius: 1, px: 1.5, py: 0.4 }}>
                      <Typography variant="caption" sx={{ color: '#A8A29E' }}>talentiq.ai — AI Match</Typography>
                    </Box>
                  </Box>

                  <Box sx={{ p: 3, bgcolor: '#ffffff' }}>
                    {/* Top AI Match job card */}
                    <Box sx={{ bgcolor: NEUTRAL_50, border: `1px solid ${NEUTRAL_200}`, borderRadius: 3, p: 2.5, mb: 2 }}>
                      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 1.5 }}>
                        <Typography variant="caption" sx={{ color: BRAND_PRIMARY, fontWeight: 700 }}>
                          🎯 Top AI Match
                        </Typography>
                        <Chip
                          label="94% match"
                          size="small"
                          sx={{ bgcolor: 'rgba(34,197,94,0.1)', color: '#16a34a', fontWeight: 700, fontSize: 11, border: '1px solid rgba(34,197,94,0.3)', height: 22 }}
                        />
                      </Box>
                      <Typography sx={{ fontWeight: 700, fontSize: 16, color: NEUTRAL_900, mb: 0.5 }}>
                        Senior React Developer
                      </Typography>
                      <Typography variant="body2" sx={{ color: '#78716C', mb: 1.5 }}>
                        Ethiopian Airlines · Addis Ababa · Full-time
                      </Typography>
                      <Box sx={{ display: 'flex', gap: 0.8, flexWrap: 'wrap' }}>
                        {['React', 'TypeScript', 'Node.js'].map((s) => (
                          <Chip
                            key={s}
                            label={s}
                            size="small"
                            sx={{ bgcolor: 'rgba(3,105,161,0.08)', color: BRAND_PRIMARY, fontWeight: 600, fontSize: 11, border: '1px solid rgba(3,105,161,0.15)', height: 22 }}
                          />
                        ))}
                      </Box>
                    </Box>

                    {/* Mini stats */}
                    <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 1.5, mb: 2 }}>
                      {[
                        { val: '94%', label: 'Match score', color: '#16a34a' },
                        { val: '2.4k', label: 'Jobs today', color: BRAND_PRIMARY },
                        { val: '3×', label: 'Faster hired', color: BRAND_SECONDARY },
                      ].map(({ val, label, color }) => (
                        <Box key={label} sx={{ bgcolor: NEUTRAL_50, border: `1px solid ${NEUTRAL_200}`, borderRadius: 2, p: 1.5, textAlign: 'center' }}>
                          <Typography sx={{ color, fontWeight: 800, fontSize: 18, lineHeight: 1.2 }}>{val}</Typography>
                          <Typography variant="caption" sx={{ color: '#A8A29E' }}>{label}</Typography>
                        </Box>
                      ))}
                    </Box>

                    {/* Live activity feed */}
                    <Box sx={{ bgcolor: NEUTRAL_50, border: `1px solid ${NEUTRAL_200}`, borderRadius: 3, p: 2 }}>
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1.5 }}>
                        <Box
                          component={motion.div}
                          animate={{ opacity: [1, 0.3, 1] }}
                          transition={{ duration: 1.5, repeat: Infinity, ease: 'easeInOut' }}
                          sx={{ width: 7, height: 7, borderRadius: '50%', bgcolor: '#10B981', flexShrink: 0 }}
                        />
                        <Typography variant="caption" sx={{ color: '#78716C', fontWeight: 700, textTransform: 'uppercase', letterSpacing: 0.8 }}>
                          Live activity
                        </Typography>
                      </Box>
                      {liveActivityItems.map((item, i) => (
                        <Box
                          key={i}
                          sx={{
                            display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start',
                            mb: i < 2 ? 1 : 0, pb: i < 2 ? 1 : 0, borderBottom: i < 2 ? '1px solid #f1f5f9' : 'none',
                          }}
                        >
                          <Typography variant="body2" sx={{ color: '#44403C', flex: 1, lineHeight: 1.4 }}>
                            {item.icon} {item.text}
                          </Typography>
                          <Typography variant="caption" sx={{ color: '#A8A29E', ml: 1.5, flexShrink: 0, whiteSpace: 'nowrap' }}>
                            {item.time} ago
                          </Typography>
                        </Box>
                      ))}
                    </Box>
                  </Box>
                </Paper>
              </motion.div>
            </motion.div>
          </Grid>
        </Grid>
      </Container>
    </Box>
  );
}
