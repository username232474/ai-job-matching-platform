'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  Box,
  Typography,
  Grid,
  Paper,
  Button,
  LinearProgress,
  Chip,
  Stack,
} from '@mui/material';
import PsychologyIcon from '@mui/icons-material/Psychology';
import TrendingUpIcon from '@mui/icons-material/TrendingUp';
import AssignmentIcon from '@mui/icons-material/Assignment';
import BookmarkIcon from '@mui/icons-material/Bookmark';
import SearchIcon from '@mui/icons-material/Search';
import AutoAwesomeIcon from '@mui/icons-material/AutoAwesome';
import EmailIcon from '@mui/icons-material/Email';
import CheckCircleOutlineIcon from '@mui/icons-material/CheckCircle';
import RadioButtonUncheckedIcon from '@mui/icons-material/RadioButtonUnchecked';
import { JobRecommendations } from './JobRecommendations';
import { TrendingSkills } from './TrendingSkills';
import { StatCard } from './StatCard';
import { BRAND, brandGradient, brandGradientSoft } from '@frontend/lib/theme/brand';

interface SeekerStats {
  totalApplications: number;
  profileComplete: number;
  matchScore: number;
  skillsCount: number;
  savedJobs: number;
  emailVerified: boolean;
  onboardingCompleted: boolean;
}

export function CandidateHome({ userName }: { userName: string }) {
  const router = useRouter();
  const [stats, setStats] = useState<SeekerStats>({
    totalApplications: 0,
    profileComplete: 0,
    matchScore: 0,
    skillsCount: 0,
    savedJobs: 0,
    emailVerified: true, // optimistic — avoids flash on load
    onboardingCompleted: true, // optimistic — hide checklist until we know otherwise
  });

  useEffect(() => {
    fetch('/api/user/stats', { credentials: 'include' })
      .then((r) => r.json())
      .then((d) => {
        if (d.stats) setStats(d.stats);
      })
      .catch(() => {});
  }, []);

  return (
    <Box>
      <Box
        sx={{
          background: brandGradient,
          color: 'white',
          px: { xs: 2, sm: 3 },
          py: { xs: 4, sm: 5 },
          borderRadius: { xs: 0, sm: '0 0 24px 24px' },
        }}
      >
        <Chip
          icon={<AutoAwesomeIcon sx={{ color: 'white !important' }} />}
          label={BRAND.tagline}
          size="small"
          sx={{
            mb: 2,
            bgcolor: 'rgba(255,255,255,0.15)',
            color: 'white',
            fontWeight: 600,
            border: '1px solid rgba(255,255,255,0.25)',
          }}
        />
        <Typography variant="h4" sx={{ fontWeight: 800, mb: 1 }}>
          Welcome back, {userName.split(' ')[0]}
        </Typography>
        <Typography variant="body1" sx={{ opacity: 0.92, maxWidth: 560, mb: 3 }}>
          Your profile powers hybrid AI matching — 65% semantic similarity, 25% keywords, 10% behavior.
        </Typography>

        <Paper
          sx={{
            p: 2.5,
            bgcolor: 'rgba(255,255,255,0.12)',
            backdropFilter: 'blur(8px)',
            border: '1px solid rgba(255,255,255,0.2)',
            borderRadius: 2,
            maxWidth: 480,
          }}
        >
          <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 1 }}>
            <Typography variant="subtitle2" sx={{ fontWeight: 600 }}>
              Profile strength
            </Typography>
            <Typography variant="subtitle2" sx={{ fontWeight: 700 }}>
              {stats.profileComplete}%
            </Typography>
          </Box>
          <LinearProgress
            variant="determinate"
            value={stats.profileComplete}
            sx={{
              height: 8,
              borderRadius: 4,
              bgcolor: 'rgba(255,255,255,0.2)',
              '& .MuiLinearProgress-bar': { bgcolor: '#fbbf24', borderRadius: 4 },
            }}
          />
          {stats.profileComplete < 100 && (
            <Button
              size="small"
              sx={{ mt: 1.5, color: 'white', borderColor: 'rgba(255,255,255,0.5)' }}
              variant="outlined"
              onClick={() => router.push('/profile')}
            >
              Complete profile for better matches
            </Button>
          )}
        </Paper>
      </Box>

      <Box sx={{ px: { xs: 2, sm: 3 }, py: 4, bgcolor: brandGradientSoft }}>

        {/* Email verification banner */}
        {!stats.emailVerified && (
          <Paper
            sx={{
              p: 2,
              mb: 3,
              borderRadius: 2,
              bgcolor: '#fffbeb',
              border: '1px solid #fcd34d',
              display: 'flex',
              alignItems: 'center',
              gap: 2,
              flexWrap: 'wrap',
            }}
          >
            <EmailIcon sx={{ color: '#d97706' }} />
            <Box sx={{ flexGrow: 1 }}>
              <Typography variant="subtitle2" sx={{ fontWeight: 700, color: '#92400e' }}>
                Verify your email to unlock all features
              </Typography>
              <Typography variant="caption" color="text.secondary">
                Check your inbox for a verification link, or request a new one.
              </Typography>
            </Box>
            <Button
              size="small"
              variant="outlined"
              sx={{ borderColor: '#d97706', color: '#d97706', flexShrink: 0 }}
              onClick={() => router.push('/verify-email')}
            >
              Verify email
            </Button>
          </Paper>
        )}

        {/* First-login onboarding checklist */}
        {!stats.onboardingCompleted && (
          <Paper sx={{ p: 3, mb: 3, borderRadius: 2, border: '1px solid', borderColor: 'divider' }}>
            <Typography variant="subtitle1" sx={{ fontWeight: 700, mb: 2 }}>
              🚀 Get started — complete these steps to get your first AI match
            </Typography>
            {[
              { label: 'Add your skills', done: stats.skillsCount > 0, path: '/profile' },
              { label: 'Write a short bio', done: false, path: '/profile' },
              { label: 'Add work experience', done: false, path: '/profile' },
              { label: 'Browse your first job', done: stats.totalApplications > 0, path: '/jobs' },
            ].map((step) => (
              <Box
                key={step.label}
                sx={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 1.5,
                  py: 1,
                  cursor: step.done ? 'default' : 'pointer',
                  opacity: step.done ? 0.5 : 1,
                }}
                onClick={() => !step.done && router.push(step.path)}
              >
                {step.done ? (
                  <CheckCircleOutlineIcon color="success" fontSize="small" />
                ) : (
                  <RadioButtonUncheckedIcon color="action" fontSize="small" />
                )}
                <Typography
                  variant="body2"
                  sx={{ textDecoration: step.done ? 'line-through' : 'none' }}
                >
                  {step.label}
                </Typography>
              </Box>
            ))}
          </Paper>
        )}
        <Grid container spacing={2} sx={{ mb: 3 }}>
          <Grid size={{ xs: 6, sm: 3 }}>
            <StatCard
              icon={<TrendingUpIcon />}
              value={stats.matchScore > 0 ? `${stats.matchScore}%` : '—'}
              label="Top match score"
              hint="From your best AI recommendation"
              accent="#7c3aed"
            />
          </Grid>
          <Grid size={{ xs: 6, sm: 3 }}>
            <StatCard
              icon={<PsychologyIcon />}
              value={stats.skillsCount}
              label="Skills on profile"
              hint="Drives semantic ranking"
              accent="#4f46e5"
            />
          </Grid>
          <Grid size={{ xs: 6, sm: 3 }}>
            <StatCard
              icon={<AssignmentIcon />}
              value={stats.totalApplications}
              label="Applications"
              accent="#0d9488"
            />
          </Grid>
          <Grid size={{ xs: 6, sm: 3 }}>
            <StatCard
              icon={<BookmarkIcon />}
              value={stats.savedJobs}
              label="Saved jobs"
              accent="#ea580c"
            />
          </Grid>
        </Grid>

        <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1} sx={{ mb: 3 }}>
          <Button
            variant="contained"
            startIcon={<SearchIcon />}
            onClick={() => router.push('/jobs')}
            sx={{ background: brandGradient, boxShadow: '0 4px 14px rgba(79,70,229,0.35)' }}
          >
            AI semantic job search
          </Button>
          <Button variant="outlined" onClick={() => router.push('/applications')}>
            Track applications
          </Button>
          <Button variant="outlined" onClick={() => router.push('/profile/resume-report')}>
            Resume intelligence
          </Button>
        </Stack>

        <Grid container spacing={3}>
          <Grid size={{ xs: 12, lg: 8 }}>
            <JobRecommendations />
          </Grid>
          <Grid size={{ xs: 12, lg: 4 }}>
            <TrendingSkills />
          </Grid>
        </Grid>
      </Box>
    </Box>
  );
}
