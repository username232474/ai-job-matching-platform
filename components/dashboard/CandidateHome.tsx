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
  Alert,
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
import { BRAND, brandGradient, brandGradientSoft } from '@/lib/theme/brand';

interface SeekerStats {
  totalApplications: number;
  profileComplete: number;
  matchScore: number;
  skillsCount: number;
  savedJobs: number;
  emailVerified: boolean;
}

const ONBOARDING_BANNER_KEY = 'onboarding_banner_shown';

export function CandidateHome({ userName }: { userName: string }) {
  const router = useRouter();
  const [stats, setStats] = useState<SeekerStats>({
    totalApplications: 0,
    profileComplete: 0,
    matchScore: 0,
    skillsCount: 0,
    savedJobs: 0,
    emailVerified: true,
  });
  const [showOnboardingBanner, setShowOnboardingBanner] = useState(false);

  useEffect(() => {
    fetch('/api/user/stats', { credentials: 'include' })
      .then((r) => r.json())
      .then((d) => {
        if (d.stats) {
          setStats(d.stats);

          // Show "Profile complete" banner once after onboarding (profileComplete >= 60)
          if (d.stats.profileComplete >= 60) {
            const alreadyShown = localStorage.getItem(ONBOARDING_BANNER_KEY);
            if (!alreadyShown) {
              setShowOnboardingBanner(true);
            }
          }
        }
      })
      .catch(() => {});
  }, []);

  const dismissBanner = () => {
    localStorage.setItem(ONBOARDING_BANNER_KEY, 'true');
    setShowOnboardingBanner(false);
  };

  // ── Derived state ──────────────────────────────────────────────────────────
  const profileComplete = stats.profileComplete;
  const isPostOnboarding = profileComplete >= 60;
  const isPartialProfile = profileComplete >= 20 && profileComplete < 60;
  const isNewUser = profileComplete < 20;

  return (
    <Box>
      {/* ── Hero banner ──────────────────────────────────────────────────────── */}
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
          Your profile powers hybrid AI matching — 65% semantic similarity, 25% keywords, 10%
          behavior.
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
              {profileComplete}%
            </Typography>
          </Box>
          <LinearProgress
            variant="determinate"
            value={profileComplete}
            sx={{
              height: 8,
              borderRadius: 4,
              bgcolor: 'rgba(255,255,255,0.2)',
              '& .MuiLinearProgress-bar': { bgcolor: '#fbbf24', borderRadius: 4 },
            }}
          />
          {profileComplete < 100 && (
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
        {/* ── Email verification banner ──────────────────────────────────── */}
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
                background: 'linear-gradient(135deg, #4f46e5, #7c3aed)',
                boxShadow: '0 4px 14px rgba(79,70,229,0.35)',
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

        {/* ── Action buttons ───────────────────────────────────────────────── */}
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
              p: 4,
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
              sx={{ background: 'linear-gradient(135deg, #4f46e5, #7c3aed)' }}
            >
              Get Started
            </Button>
          </Paper>
        )}
      </Box>
    </Box>
  );
}
