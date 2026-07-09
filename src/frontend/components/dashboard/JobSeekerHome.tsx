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
  Stack,
  Alert,
  CircularProgress,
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
import RocketLaunchIcon from '@mui/icons-material/RocketLaunch';
import CloseIcon from '@mui/icons-material/Close';
import { JobRecommendations } from './JobRecommendations';
import { TrendingSkills } from './TrendingSkills';
import { StatCard } from './StatCard';
import { BRAND, brandGradient, NEUTRAL_50, NEUTRAL_900, NEUTRAL_500, NEUTRAL_200, BRAND_PRIMARY } from '@frontend/lib/theme/brand';

interface SeekerStats {
  totalApplications: number;
  profileComplete: number;
  matchScore: number;
  skillsCount: number;
  savedJobs: number;
  emailVerified: boolean;
}

const ONBOARDING_BANNER_KEY = 'onboarding_banner_shown';

export function JobSeekerHome({ userName }: { userName: string }) {
  const router = useRouter();
  const [stats, setStats] = useState<SeekerStats>({
    totalApplications: 0,
    profileComplete: 0,
    matchScore: 0,
    skillsCount: 0,
    savedJobs: 0,
    emailVerified: true,
  });
  const [statsLoaded, setStatsLoaded] = useState(false);
  const [showOnboardingBanner, setShowOnboardingBanner] = useState(false);

  useEffect(() => {
    fetch('/api/user/stats', { credentials: 'include' })
      .then((r) => r.json())
      .then((d) => {
        if (d.stats) {
          setStats(d.stats);
          // Show "Profile complete" banner once — auto-mark as shown so it
          // doesn't reappear on every page load, only on first load after completing
          if (d.stats.profileComplete >= 60) {
            const alreadyShown = localStorage.getItem(ONBOARDING_BANNER_KEY);
            if (!alreadyShown) {
              setShowOnboardingBanner(true);
            }
          }
        }
      })
      .catch(() => {})
      .finally(() => setStatsLoaded(true));
  }, []);

  const dismissBanner = () => {
    localStorage.setItem(ONBOARDING_BANNER_KEY, 'true');
    setShowOnboardingBanner(false);
  };

  // ── Derived state ──────────────────────────────────────────────────────────
  // Don't derive any state until the API responds — avoids flash of checklist
  // then instant disappearance when the real profileComplete value comes back.
  const profileComplete = stats.profileComplete;
  const isPostOnboarding = statsLoaded && profileComplete >= 60;
  const isPartialProfile = statsLoaded && profileComplete >= 20 && profileComplete < 60;
  const isNewUser = statsLoaded && profileComplete < 20;

  // While stats are loading, show a minimal skeleton in the checklist area
  const showLoadingPlaceholder = !statsLoaded;

  return (
    <Box sx={{ bgcolor: NEUTRAL_50, minHeight: '100vh' }}>
      {/* ── Page header — clean, no gradient ─────────────────────────────────── */}
      <Box
        sx={{
          bgcolor: '#ffffff',
          borderBottom: '1px solid #E7E5E4',
          px: { xs: 2, sm: 4 },
          py: { xs: 3, sm: 4 },
        }}
      >
        <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 2 }}>
          <Box>
            <Typography variant="h5" sx={{ fontWeight: 800, color: NEUTRAL_900, mb: 0.5 }}>
              Welcome back, {userName.split(' ')[0]} 👋
            </Typography>
            <Typography variant="body2" sx={{ color: NEUTRAL_500 }}>
              {BRAND.tagline} — {profileComplete}% profile strength
            </Typography>
          </Box>
          <Box sx={{ minWidth: 200 }}>
            <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 0.5 }}>
              <Typography variant="caption" sx={{ fontWeight: 600, color: '#44403C' }}>Profile strength</Typography>
              <Typography variant="caption" sx={{ fontWeight: 700, color: profileComplete >= 80 ? '#16a34a' : profileComplete >= 40 ? '#d97706' : '#dc2626' }}>
                {profileComplete}%
              </Typography>
            </Box>
            <LinearProgress
              variant="determinate"
              value={profileComplete}
              sx={{
                height: 6,
                borderRadius: 4,
                bgcolor: NEUTRAL_200,
                '& .MuiLinearProgress-bar': {
                  borderRadius: 4,
                  bgcolor: profileComplete >= 80 ? '#16a34a' : profileComplete >= 40 ? '#f59e0b' : '#ef4444',
                },
              }}
            />
            {profileComplete < 100 && (
              <Button
                size="small"
                variant="text"
                onClick={() => router.push('/profile')}
                sx={{ mt: 0.5, p: 0, fontSize: 12, color: BRAND_PRIMARY, fontWeight: 600 }}
              >
                Complete profile →
              </Button>
            )}
          </Box>
        </Box>
      </Box>

      <Box sx={{ px: { xs: 2, sm: 4 }, py: 3 }}>
        {/* ── Email verification banner ──────────────────────────────────── */}
        {!stats.emailVerified && (
          <Paper
            sx={{
              p: 2,
              mb: 3,
              borderRadius: 2,
              bgcolor: 'rgba(251, 191, 36, 0.1)',
              border: '1px solid #fbbf24',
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

        {/* ── Loading placeholder — shown until stats API returns ──────── */}
        {showLoadingPlaceholder && (
          <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', py: 4 }}>
            <CircularProgress size={28} sx={{ color: BRAND_PRIMARY }} />
          </Box>
        )}

        {/* ── STATE 1: New user — show onboarding checklist + Complete Setup button ── */}
        {isNewUser && (
          <Paper sx={{ p: 3, mb: 3, borderRadius: 2, border: '1px solid', borderColor: 'divider' }}>
            <Typography variant="subtitle1" sx={{ fontWeight: 700, mb: 2 }}>
              🚀 Get started — complete these steps to get your first AI match
            </Typography>
            {[
              { label: 'Add your skills', done: stats.skillsCount > 0, path: '/profile' },
              { label: 'Write a short bio', done: false, path: '/profile' },
              { label: 'Add work experience', done: false, path: '/profile' },
              { label: 'Browse your first job', done: stats.totalApplications > 0, path: '/jobs' },
            ].map((s) => (
              <Box
                key={s.label}
                sx={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 1.5,
                  py: 1,
                  cursor: s.done ? 'default' : 'pointer',
                  opacity: s.done ? 0.5 : 1,
                }}
                onClick={() => !s.done && router.push(s.path)}
              >
                {s.done ? (
                  <CheckCircleOutlineIcon color="success" fontSize="small" />
                ) : (
                  <RadioButtonUncheckedIcon color="action" fontSize="small" />
                )}
                <Typography
                  variant="body2"
                  sx={{ textDecoration: s.done ? 'line-through' : 'none' }}
                >
                  {s.label}
                </Typography>
              </Box>
            ))}
            <Button
              variant="contained"
              startIcon={<RocketLaunchIcon />}
              onClick={() => router.push('/onboarding')}
              sx={{
                mt: 2,
                background: 'linear-gradient(135deg, #1B4FDB, #2563EB)',
                boxShadow: '0 4px 14px rgba(3,105,161,0.35)',
              }}
              fullWidth
            >
              Complete Setup
            </Button>
          </Paper>
        )}

        {/* ── STATE 2: Partial profile (20–60%) — nudge ──────────────────── */}
        {isPartialProfile && (
          <Alert
            severity="info"
            sx={{ mb: 3, borderRadius: 2 }}
            action={
              <Button size="small" color="inherit" onClick={() => router.push('/profile')}>
                Add Skills
              </Button>
            }
          >
            Your profile is {profileComplete}% complete. Add more skills for better matches.
          </Alert>
        )}

        {/* ── STATE 3: Post-onboarding — show success banner (once) ──────── */}
        {isPostOnboarding && showOnboardingBanner && (
          <Alert
            severity="success"
            sx={{ mb: 3, borderRadius: 2, fontWeight: 600 }}
            icon={<AutoAwesomeIcon />}
            action={
              <Button size="small" color="inherit" onClick={dismissBanner}>
                Dismiss
              </Button>
            }
            onClose={dismissBanner}
          >
            🎉 Profile complete! Your AI is working.
          </Alert>
        )}

        {/* ── Stats grid ──────────────────────────────────────────────────── */}
        <Grid container spacing={2} sx={{ mb: 3 }}>
          <Grid size={{ xs: 6, sm: 3 }}>
            <StatCard
              icon={<TrendingUpIcon />}
              value={stats.matchScore > 0 ? `${stats.matchScore}%` : '—'}
              label="Top match score"
              hint={
                stats.matchScore > 0
                  ? `${stats.matchScore}% from your best AI recommendation`
                  : 'Complete your profile to see match scores'
              }
              accent="#2563EB"
            />
          </Grid>
          <Grid size={{ xs: 6, sm: 3 }}>
            <StatCard
              icon={<PsychologyIcon />}
              value={stats.skillsCount}
              label="Skills on profile"
              hint="Drives semantic ranking"
              accent="#1B4FDB"
            />
          </Grid>
          <Grid size={{ xs: 6, sm: 3 }}>
            <StatCard
              icon={<AssignmentIcon />}
              value={stats.totalApplications}
              label="Applications"
              accent="#0F766E"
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

        {/* ── Action buttons ───────────────────────────────────────────────── */}
        <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1} sx={{ mb: 3 }}>
          <Button
            variant="contained"
            startIcon={<SearchIcon />}
            onClick={() => router.push('/jobs')}
            sx={{ background: brandGradient, boxShadow: '0 4px 14px rgba(3,105,161,0.35)' }}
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

        {/* ── Full dashboard (only show after onboarding or partial profile) ── */}
        {!isNewUser && (
          <Grid container spacing={3}>
            <Grid size={{ xs: 12, lg: 8 }}>
              <JobRecommendations />
            </Grid>
            <Grid size={{ xs: 12, lg: 4 }}>
              <TrendingSkills />
            </Grid>
          </Grid>
        )}

        {/* For new users, show a teaser instead */}
        {isNewUser && (
          <Paper
            sx={{
              p: { xs: 2, sm: 4 },
              borderRadius: 3,
              border: '2px dashed',
              borderColor: 'divider',
              textAlign: 'center',
            }}
          >
            <AutoAwesomeIcon sx={{ fontSize: 48, color: 'primary.main', mb: 1, opacity: 0.6 }} />
            <Typography variant="h6" sx={{ fontWeight: 700, mb: 1 }}>
              Your AI recommendations will appear here
            </Typography>
            <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
              Complete your profile to unlock personalized job recommendations, match scores, and
              career insights.
            </Typography>
            <Button
              variant="contained"
              onClick={() => router.push('/onboarding')}
              sx={{ background: 'linear-gradient(135deg, #1B4FDB, #2563EB)' }}
            >
              Get Started
            </Button>
          </Paper>
        )}
      </Box>
    </Box>
  );
}
