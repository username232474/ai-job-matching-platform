/*eslint-disable @typescript-eslint/no-unused-vars */
"use client";

import { useState, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import dynamic from "next/dynamic";
import { useAuth } from "@/contexts/AuthContext";
import {
  Container, Box, Typography, Button, Grid, Card, Chip, Avatar,
  Stack, IconButton, Paper, AppBar, Toolbar, Menu, MenuItem,
  Popover, Divider, Badge,
} from "@mui/material";
import { motion } from "framer-motion";
import CountUp from "react-countup";
import WorkIcon from "@mui/icons-material/Work";
import PsychologyIcon from "@mui/icons-material/Psychology";
import PeopleIcon from "@mui/icons-material/People";
import StarIcon from "@mui/icons-material/Star";
import CheckCircleIcon from "@mui/icons-material/CheckCircle";
import CalculateIcon from "@mui/icons-material/Calculate";
import NotificationsActiveIcon from "@mui/icons-material/NotificationsActive";
import AttachMoneyIcon from "@mui/icons-material/AttachMoney";
import TimelineIcon from "@mui/icons-material/Timeline";
import BoltIcon from "@mui/icons-material/Bolt";
import DashboardIcon from "@mui/icons-material/Dashboard";
import PersonIcon from "@mui/icons-material/Person";
import LogoutIcon from "@mui/icons-material/Logout";
import LoginIcon from "@mui/icons-material/Login";
import AppRegistrationIcon from "@mui/icons-material/AppRegistration";
import TrendingUpIcon from "@mui/icons-material/TrendingUp";
import MenuIcon from "@mui/icons-material/Menu";
import EmojiEventsIcon from "@mui/icons-material/EmojiEvents";
import {
  BRAND_PRIMARY, BRAND_SECONDARY, NEUTRAL_900, NEUTRAL_700,
  NEUTRAL_500, NEUTRAL_200, NEUTRAL_50, brandGradient,
} from "@frontend/lib/theme/brand";
import { SectionWrapper } from "@frontend/components/landing/SectionWrapper";
import { FeatureCard } from "@frontend/components/landing/FeatureCard";
import { PlatformDemo } from "@frontend/components/landing/PlatformDemo";
import { LandingFooter } from "@frontend/components/landing/LandingFooter";
import { CTASection } from "@frontend/components/landing/CTASection";
import { FAQSection } from "@frontend/components/landing/FAQSection";

const ChatPopup = dynamic(() => import("@frontend/components/landing/ChatPopup"), { ssr: false });

// ── Constant arrays outside component ────────────────────────────────────────

const navLinks = [
  { label: "Features", href: "#features" },
  { label: "How It Works", href: "#how-it-works" },
  { label: "FAQ", href: "#faq" },
];

const features = [
  {
    icon: <PsychologyIcon sx={{ fontSize: 40 }} />,
    title: "Smart AI Matching",
    description: "Our AI understands your skills, experience, and career goals to find the perfect match — powered by semantic embeddings.",
    color: BRAND_PRIMARY,
    illustrationType: "ai",
  },
  {
    icon: <NotificationsActiveIcon sx={{ fontSize: 40 }} />,
    title: "Real-Time Alerts",
    description: "Get instant notifications when new jobs matching your profile are posted. Never miss an opportunity.",
    color: BRAND_SECONDARY,
    illustrationType: "notification",
  },
  {
    icon: <AttachMoneyIcon sx={{ fontSize: 40 }} />,
    title: "Salary Insights",
    description: "Know your worth with real-time salary data from Ethiopian and East African job market trends.",
    color: "#0F766E",
    illustrationType: "salary",
  },
  {
    icon: <CalculateIcon sx={{ fontSize: 40 }} />,
    title: "Skills Gap Analysis",
    description: "See exactly which skills you're missing for your dream job and get personalized learning recommendations.",
    color: "#D97706",
    illustrationType: "skills",
  },
  {
    icon: <BoltIcon sx={{ fontSize: 40 }} />,
    title: "One-Click Apply",
    description: "Apply to multiple jobs instantly with your saved profile. Track every application in one place.",
    color: "#dc2626",
    illustrationType: "apply",
  },
  {
    icon: <TimelineIcon sx={{ fontSize: 40 }} />,
    title: "Career Path AI",
    description: "Visualize your career trajectory, see what roles are achievable next, and plan your growth.",
    color: "#6366F1",
    illustrationType: "career",
  },
];

const howItWorks = [
  {
    step: "01",
    title: "Create Your Profile",
    description: "Sign up and build your professional profile with skills and experience.",
    icon: <PeopleIcon sx={{ fontSize: 48 }} />,
  },
  {
    step: "02",
    title: "AI Analyzes Your Skills",
    description: "Our AI scans your profile and understands your unique strengths.",
    icon: <PsychologyIcon sx={{ fontSize: 48 }} />,
  },
  {
    step: "03",
    title: "Get Matched Instantly",
    description: "Receive personalized job recommendations that perfectly match your skills.",
    icon: <CheckCircleIcon sx={{ fontSize: 48 }} />,
  },
];

type LatestJob = {
  id: string; title: string; company: string;
  type: string; date: string;
};

// ── LandingPage component ─────────────────────────────────────────────────────

export default function LandingPage() {
  const router = useRouter();
  const { user, logout } = useAuth();
  const [mounted, setMounted] = useState(false);
  const [mobileMenuAnchor, setMobileMenuAnchor] = useState<null | HTMLElement>(null);
  const [userMenuAnchor, setUserMenuAnchor] = useState<null | HTMLElement>(null);
  const [jobsPopoverAnchor, setJobsPopoverAnchor] = useState<null | HTMLElement>(null);
  const [latestJobs, setLatestJobs] = useState<LatestJob[]>([]);
  const [jobsLoading, setJobsLoading] = useState(true);
  const [newTodayCount, setNewTodayCount] = useState(0);

  useEffect(() => { setMounted(true); }, []);

  const handleMobileMenuClose = useCallback(() => setMobileMenuAnchor(null), []);
  const handleUserMenuClose = useCallback(() => setUserMenuAnchor(null), []);
  const handleJobsPopoverClose = useCallback(() => setJobsPopoverAnchor(null), []);

  const handleLogout = useCallback(async () => {
    await fetch("/api/logout", { method: "POST" });
    handleUserMenuClose();
    window.location.replace("/");
  }, [handleUserMenuClose]);

  useEffect(() => {
    const fetchLatestJobs = async () => {
      try {
        const res = await fetch("/api/jobs?limit=3");
        if (res.ok) {
          const data = await res.json();
          const allJobs: Record<string, unknown>[] = data.jobs || [];
          const todayStart = new Date(); todayStart.setHours(0, 0, 0, 0);
          setNewTodayCount(allJobs.filter((j) => {
            const created = j.createdAt ?? j.created_at;
            return created && new Date(String(created)) >= todayStart;
          }).length);
          setLatestJobs(allJobs.slice(0, 3).map((j) => ({
            id: String(j.id ?? ""),
            title: String(j.title ?? ""),
            company: String(j.company ?? j.companyName ?? j.employer_company ?? "Company"),
            type: String(j.jobType ?? j.job_type ?? "Full-time"),
            date: j.createdAt || j.created_at
              ? (() => {
                  const diff = Math.floor((Date.now() - new Date(String(j.createdAt ?? j.created_at)).getTime()) / 86400000);
                  return diff === 0 ? "Today" : diff === 1 ? "1 day ago" : `${diff} days ago`;
                })()
              : "Recently",
          })));
        }
      } catch { /* silently fail */ }
      finally { setJobsLoading(false); }
    };
    fetchLatestJobs();
  }, []);

  return (
    <>
      {/* ── Navbar ── */}
      <AppBar position="sticky" elevation={0} sx={{ bgcolor: "rgba(255,255,255,0.98)", backdropFilter: "blur(12px)", borderBottom: `1px solid ${NEUTRAL_200}` }}>
        <Container maxWidth="xl">
          <Toolbar sx={{ justifyContent: "space-between", py: 1 }}>
            <Box sx={{ display: "flex", alignItems: "center", cursor: "pointer" }} onClick={() => router.push("/")}>
              <WorkIcon sx={{ fontSize: 30, color: BRAND_PRIMARY, mr: 1 }} />
              <Typography variant="h6" sx={{ fontWeight: 800, color: NEUTRAL_900 }}>TalentIQ</Typography>
            </Box>

            {/* Desktop nav links */}
            <Box sx={{ display: { xs: "none", md: "flex" }, alignItems: "center", gap: 3 }}>
              {navLinks.map((link) => (
                <Button key={link.label} href={link.href}
                  sx={{ color: NEUTRAL_700, fontWeight: 500, "&:hover": { color: BRAND_PRIMARY, bgcolor: "transparent" } }}>
                  {link.label}
                </Button>
              ))}
            </Box>

            {/* Desktop actions */}
            <Box sx={{ display: { xs: "none", md: "flex" }, alignItems: "center", gap: 2 }}>
              {/* Jobs bell */}
              <Popover
                open={Boolean(jobsPopoverAnchor)} anchorEl={jobsPopoverAnchor}
                onClose={handleJobsPopoverClose}
                anchorOrigin={{ vertical: "bottom", horizontal: "right" }}
                transformOrigin={{ vertical: "top", horizontal: "right" }}
                slotProps={{ paper: { sx: { mt: 1, width: 340, borderRadius: 3, boxShadow: "0 8px 32px rgba(0,0,0,0.15)", overflow: "hidden" } } }}
              >
                <Box sx={{ px: 2.5, py: 2, background: brandGradient, display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                  <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
                    <Box sx={{ width: 7, height: 7, borderRadius: "50%", bgcolor: "#10B981" }} />
                    <Typography variant="subtitle2" sx={{ fontWeight: 700, color: "white" }}>
                      {newTodayCount > 0 ? `${newTodayCount} New Today` : "Latest Openings"}
                    </Typography>
                  </Box>
                  <Chip label="LIVE" size="small" sx={{ bgcolor: "rgba(255,255,255,0.2)", color: "white", fontSize: "0.6rem", fontWeight: 700, height: 18 }} />
                </Box>
                <Box sx={{ p: 1.5, display: "flex", flexDirection: "column", gap: 0.5 }}>
                  {jobsLoading ? (
                    [1, 2, 3].map((i) => (
                      <Box key={i} sx={{ display: "flex", gap: 1.5, p: 1.5, borderRadius: 2, bgcolor: NEUTRAL_50 }}>
                        <Box sx={{ width: 36, height: 36, borderRadius: 1.5, bgcolor: NEUTRAL_200, flexShrink: 0 }} />
                        <Box sx={{ flex: 1 }}>
                          <Box sx={{ height: 10, bgcolor: NEUTRAL_200, borderRadius: 1, mb: 1, width: "60%" }} />
                          <Box sx={{ height: 8, bgcolor: NEUTRAL_50, borderRadius: 1, width: "40%" }} />
                        </Box>
                      </Box>
                    ))
                  ) : latestJobs.length > 0 ? (
                    latestJobs.map((job, idx) => (
                      <Box key={idx} onClick={() => { router.push("/jobs"); handleJobsPopoverClose(); }}
                        sx={{ display: "flex", alignItems: "center", gap: 1.5, p: 1.5, borderRadius: 2, cursor: "pointer", transition: "all 0.15s", "&:hover": { bgcolor: `rgba(27,79,219,0.05)` } }}>
                        <Avatar sx={{ width: 36, height: 36, borderRadius: 1.5, bgcolor: ["#dbeafe","#ede9fe","#dcfce7"][idx % 3], color: [BRAND_PRIMARY, BRAND_SECONDARY, "#16a34a"][idx % 3], fontWeight: 700, fontSize: "0.85rem", flexShrink: 0 }}>
                          {job.company.charAt(0)}
                        </Avatar>
                        <Box sx={{ flex: 1, minWidth: 0 }}>
                          <Typography variant="body2" sx={{ fontWeight: 600, color: "#292524", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{job.title}</Typography>
                          <Typography variant="caption" sx={{ color: NEUTRAL_500 }}>{job.company} · {job.date}</Typography>
                        </Box>
                        <Chip label={job.type} size="small" sx={{ fontSize: "0.6rem", height: 18, bgcolor: `rgba(27,79,219,0.06)`, color: BRAND_PRIMARY, fontWeight: 600, flexShrink: 0 }} />
                      </Box>
                    ))
                  ) : (
                    <Box sx={{ p: 3, textAlign: "center" }}>
                      <Typography variant="body2" color="text.secondary">No jobs yet — check back soon!</Typography>
                    </Box>
                  )}
                </Box>
                <Divider />
                <Box onClick={() => { router.push("/jobs"); handleJobsPopoverClose(); }}
                  sx={{ px: 2.5, py: 1.5, display: "flex", justifyContent: "center", cursor: "pointer", "&:hover": { bgcolor: NEUTRAL_50 } }}>
                  <Typography variant="body2" sx={{ fontWeight: 600, color: BRAND_PRIMARY }}>Browse all open positions →</Typography>
                </Box>
              </Popover>
              <IconButton onClick={(e) => setJobsPopoverAnchor(e.currentTarget)}
                sx={{ color: BRAND_PRIMARY, border: `1px solid ${NEUTRAL_200}`, borderRadius: 2, px: 1.5, gap: 0.5, "&:hover": { bgcolor: "rgba(99,102,241,0.06)" } }}>
                <Badge badgeContent={newTodayCount > 0 ? newTodayCount : null} color="error" max={9}>
                  <WorkIcon sx={{ fontSize: 20 }} />
                </Badge>
                <Typography variant="caption" sx={{ fontWeight: 600, color: BRAND_PRIMARY, display: { xs: "none", lg: "block" } }}>Jobs</Typography>
              </IconButton>

              {user ? (
                <>
                  <Button variant="outlined" startIcon={<DashboardIcon />} onClick={() => router.push("/dashboard")} sx={{ borderColor: BRAND_PRIMARY, color: BRAND_PRIMARY }}>Dashboard</Button>
                  <IconButton onClick={(e) => setUserMenuAnchor(e.currentTarget)} sx={{ p: 0 }}>
                    <Avatar sx={{ background: brandGradient, width: 40, height: 40 }}>{user.name?.charAt(0).toUpperCase()}</Avatar>
                  </IconButton>
                  <Menu anchorEl={userMenuAnchor} open={Boolean(userMenuAnchor)} onClose={handleUserMenuClose}>
                    <MenuItem onClick={() => { router.push("/profile"); handleUserMenuClose(); }}><PersonIcon sx={{ mr: 1 }} /> Profile</MenuItem>
                    <MenuItem onClick={() => { router.push("/dashboard"); handleUserMenuClose(); }}><DashboardIcon sx={{ mr: 1 }} /> Dashboard</MenuItem>
                    <MenuItem onClick={handleLogout}><LogoutIcon sx={{ mr: 1 }} /> Logout</MenuItem>
                  </Menu>
                </>
              ) : (
                <>
                  <Button variant="text" startIcon={<LoginIcon />} onClick={() => router.push("/login")} sx={{ color: BRAND_PRIMARY }}>Login</Button>
                  <Button variant="contained" startIcon={<AppRegistrationIcon />} onClick={() => router.push("/login")}>Sign Up</Button>
                </>
              )}
            </Box>

            {/* Mobile hamburger */}
            <IconButton onClick={(e) => setMobileMenuAnchor(e.currentTarget)} sx={{ display: { xs: "flex", md: "none" } }}>
              <MenuIcon />
            </IconButton>
            <Menu anchorEl={mobileMenuAnchor} open={Boolean(mobileMenuAnchor)} onClose={handleMobileMenuClose}>
              {navLinks.map((link) => (
                <MenuItem key={link.label} onClick={() => { window.location.href = link.href; handleMobileMenuClose(); }}>{link.label}</MenuItem>
              ))}
              {user ? [
                <MenuItem key="dashboard" onClick={() => { router.push("/dashboard"); handleMobileMenuClose(); }}>Dashboard</MenuItem>,
                <MenuItem key="profile" onClick={() => { router.push("/profile"); handleMobileMenuClose(); }}>Profile</MenuItem>,
                <MenuItem key="logout" onClick={handleLogout}>Logout</MenuItem>,
              ] : [
                <MenuItem key="login" onClick={() => { router.push("/login"); handleMobileMenuClose(); }}>Login</MenuItem>,
                <MenuItem key="signup" onClick={() => { router.push("/login"); handleMobileMenuClose(); }}>Sign Up</MenuItem>,
              ]}
            </Menu>
          </Toolbar>
        </Container>
      </AppBar>

      {/* ── Hero Section ── */}
      <Box sx={{ bgcolor: NEUTRAL_50, pt: { xs: 8, md: 10 }, pb: { xs: 6, md: 8 }, position: "relative", overflow: "hidden" }}>
        <Box sx={{ position: "absolute", top: -120, right: -120, width: 480, height: 480, borderRadius: "50%", background: "radial-gradient(circle, rgba(3,105,161,0.10) 0%, transparent 70%)", pointerEvents: "none" }} />
        <Box sx={{ position: "absolute", bottom: -80, left: -80, width: 360, height: 360, borderRadius: "50%", background: "radial-gradient(circle, rgba(2,132,199,0.07) 0%, transparent 70%)", pointerEvents: "none" }} />
        <Container maxWidth="xl" sx={{ position: "relative", zIndex: 1 }}>
          <Grid container spacing={{ xs: 4, md: 8 }} sx={{ alignItems: "center" }}>
            <Grid size={{ xs: 12, md: 6 }}>
              <motion.div initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.7 }}>
                <Chip label="✦ AI-Powered Recruitment" size="small" sx={{ mb: 3, bgcolor: "rgba(3,105,161,0.08)", color: BRAND_PRIMARY, fontWeight: 700, border: "1px solid rgba(3,105,161,0.2)", letterSpacing: 0.3, fontSize: 13 }} />
                <Typography component="h1" sx={{ fontSize: { xs: "2.4rem", sm: "3rem", md: "3.6rem" }, fontWeight: 900, color: NEUTRAL_900, lineHeight: 1.15, letterSpacing: "-0.03em", mb: 2.5 }}>
                  Find Work That{" "}
                  <Box component="span" sx={{ background: brandGradient, WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent" }}>Actually Fits</Box>
                </Typography>
                <Typography sx={{ fontSize: { xs: "1rem", md: "1.1rem" }, color: NEUTRAL_700, lineHeight: 1.75, mb: 4, maxWidth: 500 }}>
                  Our AI matches your skills and goals to the right opportunities — not just keywords. Get personalized job recommendations, track applications, and grow your career faster.
                </Typography>
                <Box sx={{ display: "flex", flexWrap: "wrap", gap: 2, mb: 4 }}>
                  {["✓ Free for job seekers", "✓ No credit card required", "✓ AI-matched results"].map((t) => (
                    <Typography key={t} variant="body2" sx={{ color: BRAND_PRIMARY, fontWeight: 600, fontSize: 13 }}>{t}</Typography>
                  ))}
                </Box>
                <Stack direction={{ xs: "column", sm: "row" }} spacing={1.5}>
                  <Button variant="contained" size="large" onClick={() => router.push("/register")} sx={{ px: 4, py: 1.5, fontWeight: 700, fontSize: "1rem", borderRadius: 2, boxShadow: "0 4px 20px rgba(3,105,161,0.35)" }}>
                    Get Started Free
                  </Button>
                  <Button variant="outlined" size="large" onClick={() => router.push("/jobs")} sx={{ px: 4, py: 1.5, fontWeight: 600, fontSize: "1rem", borderRadius: 2, borderColor: NEUTRAL_200, color: NEUTRAL_700, "&:hover": { borderColor: BRAND_PRIMARY, color: BRAND_PRIMARY, bgcolor: "rgba(3,105,161,0.04)" } }}>
                    Browse Jobs
                  </Button>
                </Stack>
                <Box sx={{ mt: 5, pt: 4, borderTop: `1px solid ${NEUTRAL_200}`, display: "grid", gridTemplateColumns: "repeat(2, 1fr)", gap: 2 }}>
                  {[{ number: 95, suffix: "%", label: "Match Accuracy" }, { number: 3, suffix: "×", label: "Faster Hiring" }].map((s) => (
                    <Box key={s.label} sx={{ textAlign: "center" }}>
                      <Typography sx={{ fontWeight: 900, fontSize: { xs: "1.4rem", md: "1.7rem" }, background: brandGradient, WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent", lineHeight: 1.1, letterSpacing: "-0.02em" }}>
                        <CountUp end={s.number} duration={2.5} suffix={s.suffix} enableScrollSpy scrollSpyOnce />
                      </Typography>
                      <Typography variant="caption" sx={{ color: "#A8A29E", fontWeight: 500, mt: 0.3, display: "block" }}>{s.label}</Typography>
                    </Box>
                  ))}
                </Box>
              </motion.div>
            </Grid>

            <Grid size={{ xs: 12, md: 6 }} sx={{ display: { xs: "none", md: "block" } }}>
              <motion.div initial={{ opacity: 0, y: 32 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.8, delay: 0.2 }}>
                <motion.div animate={{ y: [0, -8, 0] }} transition={{ duration: 5, repeat: Infinity, ease: "easeInOut" }}>
                  <Paper elevation={0} sx={{ borderRadius: 4, border: `1px solid ${NEUTRAL_200}`, overflow: "hidden", boxShadow: "0 20px 60px rgba(3,105,161,0.10), 0 4px 16px rgba(0,0,0,0.06)" }}>
                    <Box sx={{ px: 2.5, py: 1.5, borderBottom: "1px solid #f1f5f9", bgcolor: "#fafafa", display: "flex", alignItems: "center", gap: 1 }}>
                      {["#ef4444","#fbbf24","#22c55e"].map((c) => <Box key={c} sx={{ width: 10, height: 10, borderRadius: "50%", bgcolor: c }} />)}
                      <Box sx={{ ml: 1.5, flex: 1, bgcolor: NEUTRAL_50, borderRadius: 1, px: 1.5, py: 0.4 }}>
                        <Typography variant="caption" sx={{ color: "#A8A29E" }}>talentiq.ai — AI Match</Typography>
                      </Box>
                    </Box>
                    <Box sx={{ p: 3, bgcolor: "#ffffff" }}>
                      <Box sx={{ bgcolor: NEUTRAL_50, border: `1px solid ${NEUTRAL_200}`, borderRadius: 3, p: 2.5, mb: 2 }}>
                        <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "center", mb: 1.5 }}>
                          <Typography variant="caption" sx={{ color: BRAND_PRIMARY, fontWeight: 700 }}>🎯 Top AI Match</Typography>
                          <Chip label="94% match" size="small" sx={{ bgcolor: "rgba(34,197,94,0.1)", color: "#16a34a", fontWeight: 700, fontSize: 11, border: "1px solid rgba(34,197,94,0.3)", height: 22 }} />
                        </Box>
                        <Typography sx={{ fontWeight: 700, fontSize: 16, color: NEUTRAL_900, mb: 0.5 }}>Senior React Developer</Typography>
                        <Typography variant="body2" sx={{ color: NEUTRAL_500, mb: 1.5 }}>Ethiopian Airlines · Addis Ababa · Full-time</Typography>
                        <Box sx={{ display: "flex", gap: 0.8, flexWrap: "wrap" }}>
                          {["React","TypeScript","Node.js"].map((s) => (
                            <Chip key={s} label={s} size="small" sx={{ bgcolor: "rgba(3,105,161,0.08)", color: BRAND_PRIMARY, fontWeight: 600, fontSize: 11, border: "1px solid rgba(3,105,161,0.15)", height: 22 }} />
                          ))}
                        </Box>
                      </Box>
                      <Box sx={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 1.5, mb: 2 }}>
                        {[{ val: "94%", label: "Match score", color: "#16a34a" }, { val: "2.4k", label: "Jobs today", color: BRAND_PRIMARY }, { val: "3×", label: "Faster hired", color: BRAND_SECONDARY }].map(({ val, label, color }) => (
                          <Box key={label} sx={{ bgcolor: NEUTRAL_50, border: `1px solid ${NEUTRAL_200}`, borderRadius: 2, p: 1.5, textAlign: "center" }}>
                            <Typography sx={{ color, fontWeight: 800, fontSize: 18, lineHeight: 1.2 }}>{val}</Typography>
                            <Typography variant="caption" sx={{ color: "#A8A29E" }}>{label}</Typography>
                          </Box>
                        ))}
                      </Box>
                      <Box sx={{ bgcolor: NEUTRAL_50, border: `1px solid ${NEUTRAL_200}`, borderRadius: 3, p: 2 }}>
                        <Box sx={{ display: "flex", alignItems: "center", gap: 1, mb: 1.5 }}>
                          <Box sx={{ width: 7, height: 7, borderRadius: "50%", bgcolor: "#10B981", flexShrink: 0 }} />
                          <Typography variant="caption" sx={{ color: NEUTRAL_500, fontWeight: 700, textTransform: "uppercase", letterSpacing: 0.8 }}>Live activity</Typography>
                        </Box>
                        {[{ icon: "✅", text: "Aisha matched Backend Engineer at Safaricom", time: "2m" }, { icon: "📨", text: "Application viewed by Dashen Bank", time: "5m" }, { icon: "🚀", text: "Yonas got interview at iCog Labs", time: "12m" }].map((item, i) => (
                          <Box key={i} sx={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", mb: i < 2 ? 1 : 0, pb: i < 2 ? 1 : 0, borderBottom: i < 2 ? "1px solid #f1f5f9" : "none" }}>
                            <Typography variant="body2" sx={{ color: NEUTRAL_700, flex: 1, lineHeight: 1.4 }}>{item.icon} {item.text}</Typography>
                            <Typography variant="caption" sx={{ color: "#A8A29E", ml: 1.5, flexShrink: 0, whiteSpace: "nowrap" }}>{item.time} ago</Typography>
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

      {/* ── How It Works ── */}
      <SectionWrapper>
        <Container maxWidth="xl" sx={{ py: 8 }} id="how-it-works">
          <Typography variant="h3" align="center" sx={{ fontWeight: 800, mb: 2 }}>How It Works</Typography>
          <Typography variant="h6" align="center" sx={{ color: NEUTRAL_500, mb: 6 }}>Watch our platform demo to see how easy it is</Typography>
          <Grid container spacing={6}>
            <Grid size={{ xs: 12, md: 6 }}>
              <PlatformDemo />
            </Grid>
            <Grid size={{ xs: 12, md: 6 }}>
              <Grid container spacing={3}>
                {howItWorks.map((step, index) => (
                  <Grid size={{ xs: 12 }} key={index}>
                    <Card sx={{ p: 2, display: "flex", alignItems: "center", gap: 2 }}>
                      <Box sx={{ width: 50, height: 50, borderRadius: "50%", bgcolor: "#e0e7ff", display: "flex", alignItems: "center", justifyContent: "center", color: BRAND_PRIMARY }}>
                        {step.icon}
                      </Box>
                      <Box>
                        <Typography variant="caption" sx={{ color: BRAND_PRIMARY, fontWeight: 600 }}>{step.step}</Typography>
                        <Typography variant="h6" sx={{ fontWeight: 600 }}>{step.title}</Typography>
                        <Typography variant="body2" color="text.secondary">{step.description}</Typography>
                      </Box>
                    </Card>
                  </Grid>
                ))}
              </Grid>
            </Grid>
          </Grid>
        </Container>
      </SectionWrapper>

      {/* ── Features ── */}
      <SectionWrapper>
        <Box sx={{ bgcolor: NEUTRAL_50, py: 8 }} id="features">
          <Container maxWidth="xl">
            <Typography variant="h3" align="center" sx={{ fontWeight: 800, mb: 2 }}>Powerful Features</Typography>
            <Typography variant="h6" align="center" sx={{ color: NEUTRAL_500, mb: 6 }}>Everything you need to advance your career</Typography>
            <Grid container spacing={4}>
              {features.map((feature, index) => (
                <Grid size={{ xs: 12, sm: 6, md: 4 }} key={index}>
                  <FeatureCard {...feature} />
                </Grid>
              ))}
            </Grid>
          </Container>
        </Box>
      </SectionWrapper>

      {/* ── Career Path Intelligence ── */}
      <SectionWrapper>
        <Box sx={{ bgcolor: NEUTRAL_50, py: 8 }}>
          <Container maxWidth="xl">
            <Typography variant="h3" align="center" sx={{ fontWeight: 800, mb: 2, color: NEUTRAL_900 }}>Career Path Intelligence</Typography>
            <Typography variant="body1" align="center" sx={{ color: NEUTRAL_500, mb: 6 }}>Visual roadmap showing where you are → where you can go</Typography>
            <Grid container spacing={3} sx={{ justifyContent: "center" }}>
              <Grid size={{ xs: 12, md: 10 }}>
                <Card sx={{ p: 4, bgcolor: "white", borderRadius: 4 }}>
                  <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 2 }}>
                    {[
                      { icon: <PeopleIcon sx={{ color: BRAND_PRIMARY }} />, bg: "#e0e7ff", title: "Junior Dev", sub: "You are here" },
                      null,
                      { icon: <WorkIcon sx={{ color: "#22c55e" }} />, bg: "#d4edda", title: "Mid-Level Dev", sub: "2-3 years" },
                      null,
                      { icon: <EmojiEventsIcon sx={{ color: "#22c55e" }} />, bg: "#d4edda", title: "Senior Dev", sub: "3-5 years" },
                      null,
                      { icon: <StarIcon sx={{ color: "#f59e0b" }} />, bg: "#fef3c7", title: "Lead/Architect", sub: "5+ years" },
                    ].map((item, i) =>
                      item === null ? (
                        <Box key={i} sx={{ flex: 0.5, textAlign: "center" }}>
                          <TrendingUpIcon sx={{ color: BRAND_PRIMARY, fontSize: 40 }} />
                        </Box>
                      ) : (
                        <Box key={i} sx={{ textAlign: "center", flex: 1 }}>
                          <Box sx={{ width: 60, height: 60, borderRadius: "50%", bgcolor: item.bg, display: "flex", alignItems: "center", justifyContent: "center", mx: "auto", mb: 1 }}>
                            {item.icon}
                          </Box>
                          <Typography variant="subtitle2" sx={{ fontWeight: 600 }}>{item.title}</Typography>
                          <Typography variant="caption" color="text.secondary">{item.sub}</Typography>
                        </Box>
                      )
                    )}
                  </Box>
                </Card>
              </Grid>
            </Grid>
          </Container>
        </Box>
      </SectionWrapper>

      {/* ── FAQ ── */}
      <SectionWrapper><FAQSection /></SectionWrapper>

      {/* ── CTA ── */}
      <CTASection />

      {/* ── Footer ── */}
      <LandingFooter />

      {/* ── Chat ── */}
      <ChatPopup />
    </>
  );
}
