'use client';

import { useState, useCallback, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import {
  AppBar,
  Toolbar,
  Container,
  Box,
  Typography,
  Button,
  IconButton,
  Avatar,
  Menu,
  MenuItem,
  Popover,
  Divider,
  Badge,
  Chip,
} from '@mui/material';
import WorkIcon from '@mui/icons-material/Work';
import MenuIcon from '@mui/icons-material/Menu';
import DashboardIcon from '@mui/icons-material/Dashboard';
import PersonIcon from '@mui/icons-material/Person';
import LogoutIcon from '@mui/icons-material/Logout';
import LoginIcon from '@mui/icons-material/Login';
import AppRegistrationIcon from '@mui/icons-material/AppRegistration';
import { useAuth } from '@/contexts/AuthContext';
import {
  BRAND_PRIMARY,
  BRAND_SECONDARY,
  NEUTRAL_200,
  NEUTRAL_700,
  NEUTRAL_900,
  NEUTRAL_50,
  brandGradient,
} from '@frontend/lib/theme/brand';

const navLinks = [
  { label: 'Features', href: '#features' },
  { label: 'How It Works', href: '#how-it-works' },
  { label: 'FAQ', href: '#faq' },
];

type Job = {
  id: string;
  title: string;
  company: string;
  type: string;
  date: string;
};

export function LandingNavbar() {
  const router = useRouter();
  const { user } = useAuth();
  const [mobileMenuAnchor, setMobileMenuAnchor] = useState<null | HTMLElement>(null);
  const [userMenuAnchor, setUserMenuAnchor] = useState<null | HTMLElement>(null);
  const [jobsPopoverAnchor, setJobsPopoverAnchor] = useState<null | HTMLElement>(null);
  const [latestJobs, setLatestJobs] = useState<Job[]>([]);
  const [jobsLoading, setJobsLoading] = useState(true);
  const [newTodayCount, setNewTodayCount] = useState(0);

  useEffect(() => {
    const fetchLatestJobs = async () => {
      try {
        const res = await fetch('/api/jobs?limit=3');
        if (res.ok) {
          const data = await res.json();
          const allJobs: Record<string, unknown>[] = data.jobs || [];
          const todayStart = new Date();
          todayStart.setHours(0, 0, 0, 0);
          const todayCount = allJobs.filter((j) => {
            const created = j.createdAt ?? j.created_at;
            return created && new Date(String(created)) >= todayStart;
          }).length;
          setNewTodayCount(todayCount);
          setLatestJobs(
            allJobs.slice(0, 3).map((j: Record<string, unknown>) => ({
              id: String(j.id ?? ''),
              title: String(j.title ?? ''),
              company: String(j.company ?? j.companyName ?? j.employer_company ?? 'Company'),
              type: String(j.jobType ?? j.job_type ?? 'Full-time'),
              date:
                j.createdAt || j.created_at
                  ? (() => {
                      const diff = Math.floor(
                        (Date.now() - new Date(String(j.createdAt ?? j.created_at)).getTime()) /
                          86400000,
                      );
                      return diff === 0 ? 'Today' : diff === 1 ? '1 day ago' : `${diff} days ago`;
                    })()
                  : 'Recently',
            })),
          );
        }
      } catch {
        // silently fail
      } finally {
        setJobsLoading(false);
      }
    };
    fetchLatestJobs();
  }, []);

  const handleMobileMenuOpen = useCallback((e: React.MouseEvent<HTMLElement>) => {
    setMobileMenuAnchor(e.currentTarget);
  }, []);
  const handleMobileMenuClose = useCallback(() => setMobileMenuAnchor(null), []);
  const handleUserMenuOpen = useCallback((e: React.MouseEvent<HTMLElement>) => {
    setUserMenuAnchor(e.currentTarget);
  }, []);
  const handleUserMenuClose = useCallback(() => setUserMenuAnchor(null), []);
  const handleJobsPopoverOpen = useCallback((e: React.MouseEvent<HTMLElement>) => {
    setJobsPopoverAnchor(e.currentTarget);
  }, []);
  const handleJobsPopoverClose = useCallback(() => setJobsPopoverAnchor(null), []);
  const handleLogout = useCallback(async () => {
    await fetch('/api/logout', { method: 'POST' });
    handleUserMenuClose();
    window.location.replace('/');
  }, [handleUserMenuClose]);

  return (
    <AppBar
      position="sticky"
      elevation={0}
      sx={{ bgcolor: 'rgba(255,255,255,0.98)', backdropFilter: 'blur(12px)', borderBottom: `1px solid ${NEUTRAL_200}` }}
    >
      <Container maxWidth="lg">
        <Toolbar sx={{ justifyContent: 'space-between', py: 1 }}>
          {/* Logo */}
          <Box
            sx={{ display: 'flex', alignItems: 'center', cursor: 'pointer' }}
            onClick={() => router.push('/')}
          >
            <WorkIcon sx={{ fontSize: 30, color: BRAND_PRIMARY, mr: 1 }} />
            <Typography variant="h6" sx={{ fontWeight: 800, color: NEUTRAL_900 }}>
              TalentIQ
            </Typography>
          </Box>

          {/* Desktop nav links */}
          <Box sx={{ display: { xs: 'none', md: 'flex' }, alignItems: 'center', gap: 3 }}>
            {navLinks.map((link) => (
              <Button
                key={link.label}
                href={link.href}
                sx={{ color: NEUTRAL_700, fontWeight: 500, '&:hover': { color: BRAND_PRIMARY, bgcolor: 'transparent' } }}
              >
                {link.label}
              </Button>
            ))}
          </Box>

          {/* Desktop actions */}
          <Box sx={{ display: { xs: 'none', md: 'flex' }, alignItems: 'center', gap: 2 }}>
            {/* Live Jobs Bell */}
            <Popover
              open={Boolean(jobsPopoverAnchor)}
              anchorEl={jobsPopoverAnchor}
              onClose={handleJobsPopoverClose}
              anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
              transformOrigin={{ vertical: 'top', horizontal: 'right' }}
              slotProps={{ paper: { sx: { mt: 1, width: 340, borderRadius: 3, boxShadow: '0 8px 32px rgba(0,0,0,0.15)', overflow: 'hidden' } } }}
            >
              <Box
                sx={{
                  px: 2.5, py: 2,
                  background: brandGradient,
                  display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                }}
              >
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                  <Box sx={{ width: 7, height: 7, borderRadius: '50%', bgcolor: '#10B981' }} />
                  <Typography variant="subtitle2" sx={{ fontWeight: 700, color: 'white' }}>
                    {newTodayCount > 0 ? `${newTodayCount} New Today` : 'Latest Openings'}
                  </Typography>
                </Box>
                <Chip
                  label="LIVE"
                  size="small"
                  sx={{ bgcolor: 'rgba(255,255,255,0.2)', color: 'white', fontSize: '0.6rem', fontWeight: 700, height: 18 }}
                />
              </Box>
              <Box sx={{ p: 1.5, display: 'flex', flexDirection: 'column', gap: 0.5 }}>
                {jobsLoading
                  ? [1, 2, 3].map((i) => (
                      <Box key={i} sx={{ display: 'flex', gap: 1.5, p: 1.5, borderRadius: 2, bgcolor: NEUTRAL_50 }}>
                        <Box sx={{ width: 36, height: 36, borderRadius: 1.5, bgcolor: NEUTRAL_200, flexShrink: 0 }} />
                        <Box sx={{ flex: 1 }}>
                          <Box sx={{ height: 10, bgcolor: NEUTRAL_200, borderRadius: 1, mb: 1, width: '60%' }} />
                          <Box sx={{ height: 8, bgcolor: NEUTRAL_50, borderRadius: 1, width: '40%' }} />
                        </Box>
                      </Box>
                    ))
                  : latestJobs.length > 0
                  ? latestJobs.map((job, idx) => (
                      <Box
                        key={idx}
                        onClick={() => { router.push('/jobs'); handleJobsPopoverClose(); }}
                        sx={{ display: 'flex', alignItems: 'center', gap: 1.5, p: 1.5, borderRadius: 2, cursor: 'pointer', transition: 'all 0.15s', '&:hover': { bgcolor: `rgba(27,79,219,0.05)` } }}
                      >
                        <Avatar
                          sx={{ width: 36, height: 36, borderRadius: 1.5, bgcolor: ['#dbeafe', '#ede9fe', '#dcfce7'][idx % 3], color: [BRAND_PRIMARY, BRAND_SECONDARY, '#16a34a'][idx % 3], fontWeight: 700, fontSize: '0.85rem', flexShrink: 0 }}
                        >
                          {job.company.charAt(0)}
                        </Avatar>
                        <Box sx={{ flex: 1, minWidth: 0 }}>
                          <Typography variant="body2" sx={{ fontWeight: 600, color: '#292524', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                            {job.title}
                          </Typography>
                          <Typography variant="caption" sx={{ color: '#78716C' }}>
                            {job.company} · {job.date}
                          </Typography>
                        </Box>
                        <Chip label={job.type} size="small" sx={{ fontSize: '0.6rem', height: 18, bgcolor: `rgba(27,79,219,0.06)`, color: BRAND_PRIMARY, fontWeight: 600, flexShrink: 0 }} />
                      </Box>
                    ))
                  : (
                      <Box sx={{ p: 3, textAlign: 'center' }}>
                        <Typography variant="body2" color="text.secondary">No jobs yet — check back soon!</Typography>
                      </Box>
                    )}
              </Box>
              <Divider />
              <Box
                onClick={() => { router.push('/jobs'); handleJobsPopoverClose(); }}
                sx={{ px: 2.5, py: 1.5, display: 'flex', justifyContent: 'center', cursor: 'pointer', '&:hover': { bgcolor: NEUTRAL_50 } }}
              >
                <Typography variant="body2" sx={{ fontWeight: 600, color: BRAND_PRIMARY }}>
                  Browse all open positions →
                </Typography>
              </Box>
            </Popover>

            <IconButton
              onClick={handleJobsPopoverOpen}
              sx={{ color: BRAND_PRIMARY, border: `1px solid ${NEUTRAL_200}`, borderRadius: 2, px: 1.5, gap: 0.5, '&:hover': { bgcolor: 'rgba(99,102,241,0.06)' } }}
            >
              <Badge badgeContent={newTodayCount > 0 ? newTodayCount : null} color="error" max={9}>
                <WorkIcon sx={{ fontSize: 20 }} />
              </Badge>
              <Typography variant="caption" sx={{ fontWeight: 600, color: BRAND_PRIMARY, display: { xs: 'none', lg: 'block' } }}>
                Jobs
              </Typography>
            </IconButton>

            {user ? (
              <>
                <Button
                  variant="outlined"
                  startIcon={<DashboardIcon />}
                  onClick={() => router.push('/dashboard')}
                  sx={{ borderColor: BRAND_PRIMARY, color: BRAND_PRIMARY }}
                >
                  Dashboard
                </Button>
                <IconButton onClick={handleUserMenuOpen} sx={{ p: 0 }}>
                  <Avatar sx={{ background: brandGradient, width: 40, height: 40 }}>
                    {user.name?.charAt(0).toUpperCase()}
                  </Avatar>
                </IconButton>
                <Menu anchorEl={userMenuAnchor} open={Boolean(userMenuAnchor)} onClose={handleUserMenuClose}>
                  <MenuItem onClick={() => { router.push('/profile'); handleUserMenuClose(); }}>
                    <PersonIcon sx={{ mr: 1 }} /> Profile
                  </MenuItem>
                  <MenuItem onClick={() => { router.push('/dashboard'); handleUserMenuClose(); }}>
                    <DashboardIcon sx={{ mr: 1 }} /> Dashboard
                  </MenuItem>
                  <MenuItem onClick={handleLogout}>
                    <LogoutIcon sx={{ mr: 1 }} /> Logout
                  </MenuItem>
                </Menu>
              </>
            ) : (
              <>
                <Button variant="text" startIcon={<LoginIcon />} onClick={() => router.push('/login')} sx={{ color: BRAND_PRIMARY }}>
                  Login
                </Button>
                <Button variant="contained" startIcon={<AppRegistrationIcon />} onClick={() => router.push('/login')}>
                  Sign Up
                </Button>
              </>
            )}
          </Box>

          {/* Mobile hamburger */}
          <IconButton onClick={handleMobileMenuOpen} sx={{ display: { xs: 'flex', md: 'none' } }}>
            <MenuIcon />
          </IconButton>
          <Menu anchorEl={mobileMenuAnchor} open={Boolean(mobileMenuAnchor)} onClose={handleMobileMenuClose}>
            {navLinks.map((link) => (
              <MenuItem key={link.label} onClick={() => { window.location.href = link.href; handleMobileMenuClose(); }}>
                {link.label}
              </MenuItem>
            ))}
            {user
              ? [
                  <MenuItem key="dashboard" onClick={() => { router.push('/dashboard'); handleMobileMenuClose(); }}>Dashboard</MenuItem>,
                  <MenuItem key="profile" onClick={() => { router.push('/profile'); handleMobileMenuClose(); }}>Profile</MenuItem>,
                  <MenuItem key="logout" onClick={handleLogout}>Logout</MenuItem>,
                ]
              : [
                  <MenuItem key="login" onClick={() => { router.push('/login'); handleMobileMenuClose(); }}>Login</MenuItem>,
                  <MenuItem key="signup" onClick={() => { router.push('/login'); handleMobileMenuClose(); }}>Sign Up</MenuItem>,
                ]}
          </Menu>
        </Toolbar>
      </Container>
    </AppBar>
  );
}
