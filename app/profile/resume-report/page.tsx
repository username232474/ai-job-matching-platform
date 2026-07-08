'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/contexts/AuthContext';
import { AppShell } from '@/components/layout/AppShell';
import {
  Box,
  Typography,
  Card,
  CardContent,
  Chip,
  Grid,
  LinearProgress,
  CircularProgress,
  Alert,
  Button,
  Divider,
  List,
  ListItem,
  ListItemIcon,
  ListItemText,
  Paper,
  Avatar,
} from '@mui/material';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import WarningAmberIcon from '@mui/icons-material/WarningAmber';
import TipsAndUpdatesIcon from '@mui/icons-material/TipsAndUpdates';
import InsertDriveFileIcon from '@mui/icons-material/InsertDriveFile';
import AutoAwesomeIcon from '@mui/icons-material/AutoAwesome';
import TrendingUpIcon from '@mui/icons-material/TrendingUp';
import AttachMoneyIcon from '@mui/icons-material/AttachMoney';
import WorkIcon from '@mui/icons-material/Work';
import { brandGradient } from '@frontend/lib/theme/brand';

interface ResumeReport {
  score: number;
  detectedSkills: string[];
  missingSkills: { name: string; demand: number }[];
  topMatches: { title: string; company: string; location: string; matchScore: number; id: string }[];
  careerStage: string;
  salaryEstimate: string;
  recommendations: string[];
}

const STAGE_SALARY: Record<string, string> = {
  entry: '15,000 – 30,000 ETB',
  mid: '30,000 – 60,000 ETB',
  senior: '60,000 – 100,000 ETB',
  lead: '100,000 – 150,000 ETB',
  architect: '150,000+ ETB',
};

function getScoreColor(score: number) {
  if (score >= 75) return '#16a34a';
  if (score >= 50) return '#d97706';
  return '#dc2626';
}

function getScoreLabel(score: number) {
  if (score >= 75) return 'Strong';
  if (score >= 50) return 'Average';
  return 'Needs Work';
}

export default function ResumeReportPage() {
  const { user, loading: authLoading } = useAuth();
  const router = useRouter();

  const [report, setReport] = useState<ResumeReport | null>(null);
  const [loading, setLoading] = useState(true);
  const [hasResume, setHasResume] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!authLoading && !user) {
      router.replace('/login');
    }
  }, [user, authLoading, router]);

  useEffect(() => {
    if (!user) return;
    loadReport();
  }, [user]);

  async function loadReport() {
    try {
      setLoading(true);
      // 1. Fetch profile
      const profileRes = await fetch('/api/profile', { credentials: 'include' });
      if (!profileRes.ok) throw new Error('Failed to load profile');
      const profileData = await profileRes.json();

      const profile = profileData.profile ?? {};
      const skills: string[] = (profileData.skills ?? []).map((s: any) => s.name as string);
      const workExp: any[] = profileData.workExperience ?? [];
      const education: any[] = profileData.education ?? [];

      setHasResume(!!profile.resumeUrl);
      if (!profile.resumeUrl) {
        setLoading(false);
        return;
      }

      // 2. Fetch missing skills from DB (via a dedicated skills-gap API that exists)
      let missingSkills: { name: string; demand: number }[] = [];
      try {
        const gapRes = await fetch('/api/matching/skill-gap?jobId=market', { credentials: 'include' });
        if (gapRes.ok) {
          const gapData = await gapRes.json();
          missingSkills = (gapData.missing ?? []).slice(0, 8).map((s: any) => ({
            name: typeof s === 'string' ? s : s.name,
            demand: s.demand ?? 1,
          }));
        }
      } catch { /* non-critical */ }

      // 3. Fetch top 3 job matches
      let topMatches: ResumeReport['topMatches'] = [];
      try {
        const matchRes = await fetch('/api/recommendations/jobs?limit=3', { credentials: 'include' });
        if (matchRes.ok) {
          const matchData = await matchRes.json();
          const items = matchData.recommendations ?? matchData.jobs ?? [];
          topMatches = items.slice(0, 3).map((item: any) => ({
            title: item.job?.title ?? item.title ?? 'Unknown role',
            company: item.job?.companyName ?? item.companyName ?? 'Unknown company',
            location: item.job?.location ?? item.location ?? 'Ethiopia',
            matchScore: Math.min(100, Math.max(0, Math.round(item.matchScore ?? item.score ?? 0))),
            id: item.job?.id ?? item.id ?? '',
          }));
        }
      } catch { /* non-critical */ }

      // 4. Compute resume score
      let score = 20; // base
      if (skills.length > 0) score += Math.min(30, skills.length * 3);
      if (workExp.length > 0) score += Math.min(20, workExp.length * 7);
      if (education.length > 0) score += 10;
      if (profile.bio) score += 5;
      if (profile.linkedinUrl || profile.githubUrl) score += 5;
      if (profile.location) score += 5;
      if (profile.resumeUrl) score += 5;
      score = Math.min(100, score);

      // 5. Determine career stage
      const totalSignal = workExp.length * 2 + skills.length * 0.5;
      let careerStage = 'entry';
      if (totalSignal >= 18) careerStage = 'architect';
      else if (totalSignal >= 12) careerStage = 'lead';
      else if (totalSignal >= 7) careerStage = 'senior';
      else if (totalSignal >= 3) careerStage = 'mid';

      // 6. Build recommendations
      const recommendations: string[] = [];
      if (skills.length < 5) recommendations.push('Add at least 5 skills to your profile to improve match scores and visibility.');
      if (workExp.length === 0) recommendations.push('Add your work experience entries — even internships and freelance projects count.');
      if (!profile.bio) recommendations.push('Write a professional bio (3–5 sentences) to help employers understand your background.');
      if (!profile.linkedinUrl) recommendations.push('Link your LinkedIn profile to increase credibility with employers.');
      if (!profile.githubUrl && skills.some((s) => ['javascript', 'python', 'react', 'node'].includes(s.toLowerCase()))) {
        recommendations.push('Link your GitHub profile to showcase your code and projects.');
      }
      if (missingSkills.length > 0) {
        recommendations.push(`Learn in-demand skills: ${missingSkills.slice(0, 3).map((s) => s.name).join(', ')} to stand out in the market.`);
      }
      if (score < 70) recommendations.push('Complete your profile to reach 70+ score — fully filled profiles get 3× more recruiter views.');

      setReport({
        score,
        detectedSkills: skills,
        missingSkills,
        topMatches,
        careerStage,
        salaryEstimate: STAGE_SALARY[careerStage] ?? '15,000 – 30,000 ETB',
        recommendations: recommendations.slice(0, 5),
      });
    } catch (err) {
      setError('Failed to load resume report. Please try again.');
    } finally {
      setLoading(false);
    }
  }

  if (authLoading || loading) {
    return (
      <AppShell>
        <Box sx={{ display: 'flex', justifyContent: 'center', mt: 8 }}>
          <CircularProgress />
        </Box>
      </AppShell>
    );
  }

  if (!user) return null;

  // No resume uploaded
  if (!hasResume) {
    return (
      <AppShell>
        <Box sx={{ maxWidth: 600, mx: 'auto', mt: 6, textAlign: 'center' }}>
          <InsertDriveFileIcon sx={{ fontSize: 80, color: 'text.disabled', mb: 2 }} />
          <Typography variant="h5" sx={{ fontWeight: 700, mb: 1 }}>
            No Resume URL Found
          </Typography>
          <Typography variant="body1" color="text.secondary" sx={{ mb: 3 }}>
            You haven&apos;t added a resume URL to your profile yet. Add a link to your PDF resume to
            unlock the full AI resume intelligence report.
          </Typography>
          <Button
            variant="contained"
            size="large"
            onClick={() => router.push('/profile')}
            startIcon={<InsertDriveFileIcon />}
          >
            Add Resume URL in Profile
          </Button>
        </Box>
      </AppShell>
    );
  }

  if (error) {
    return (
      <AppShell>
        <Alert severity="error" sx={{ maxWidth: 600, mx: 'auto', mt: 4 }}>
          {error}
        </Alert>
      </AppShell>
    );
  }

  if (!report) return null;

  const scoreColor = getScoreColor(report.score);
  const scoreLabel = getScoreLabel(report.score);

  return (
    <AppShell>
      {/* Hero banner */}
      <Box
        sx={{
          background: brandGradient,
          borderRadius: 3,
          p: { xs: 3, md: 5 },
          mb: 4,
          color: '#fff',
        }}
      >
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1 }}>
          <AutoAwesomeIcon sx={{ fontSize: 32 }} />
          <Typography variant="h4" sx={{ fontWeight: 800 }}>
            Resume Intelligence Report
          </Typography>
        </Box>
        <Typography variant="h6" sx={{ opacity: 0.9, fontWeight: 400 }}>
          AI-powered analysis of your profile and market fit
        </Typography>
      </Box>

      <Grid container spacing={3}>
        {/* Score card */}
        <Grid size={{ xs: 12, md: 4 }}>
          <Card sx={{ textAlign: 'center', p: 2 }}>
            <CardContent>
              <Typography variant="subtitle2" color="text.secondary" sx={{ mb: 2, fontWeight: 700, letterSpacing: 1 }}>
                RESUME SCORE
              </Typography>
              <Box sx={{ position: 'relative', display: 'inline-flex', mb: 2 }}>
                <CircularProgress
                  variant="determinate"
                  value={100}
                  size={120}
                  thickness={4}
                  sx={{ color: '#E7E5E4', position: 'absolute' }}
                />
                <CircularProgress
                  variant="determinate"
                  value={report.score}
                  size={120}
                  thickness={4}
                  sx={{ color: scoreColor }}
                />
                <Box
                  sx={{
                    top: 0, left: 0, bottom: 0, right: 0,
                    position: 'absolute',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <Box>
                    <Typography variant="h4" sx={{ fontWeight: 900, color: scoreColor }}>
                      {report.score}
                    </Typography>
                    <Typography variant="caption" color="text.secondary">
                      / 100
                    </Typography>
                  </Box>
                </Box>
              </Box>
              <Typography variant="h6" sx={{ fontWeight: 700, color: scoreColor, mb: 1 }}>
                {scoreLabel}
              </Typography>
              <Divider sx={{ my: 2 }} />
              <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 1, mb: 1 }}>
                <WorkIcon fontSize="small" color="primary" />
                <Typography variant="body2" sx={{ fontWeight: 600, textTransform: 'capitalize' }}>
                  {report.careerStage} Level
                </Typography>
              </Box>
              <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 0.5 }}>
                <AttachMoneyIcon fontSize="small" color="success" />
                <Typography variant="body2" color="success.main" sx={{ fontWeight: 600 }}>
                  {report.salaryEstimate} / mo
                </Typography>
              </Box>
            </CardContent>
          </Card>

          {/* Career stage info */}
          <Card sx={{ mt: 2 }}>
            <CardContent>
              <Typography variant="subtitle2" sx={{ fontWeight: 700, mb: 2 }}>
                CAREER STAGE
              </Typography>
              <Box
                sx={{
                  bgcolor: 'primary.main',
                  color: '#fff',
                  borderRadius: 2,
                  p: 2,
                  textAlign: 'center',
                  textTransform: 'capitalize',
                }}
              >
                <Typography variant="h5" sx={{ fontWeight: 800 }}>
                  {report.careerStage}
                </Typography>
                <Typography variant="caption" sx={{ opacity: 0.85 }}>
                  based on your profile data
                </Typography>
              </Box>
              <Button
                variant="outlined"
                fullWidth
                sx={{ mt: 2 }}
                onClick={() => router.push('/career-roadmap')}
                endIcon={<TrendingUpIcon />}
              >
                View Career Roadmap
              </Button>
            </CardContent>
          </Card>
        </Grid>

        {/* Main content */}
        <Grid size={{ xs: 12, md: 8 }}>
          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
            {/* Detected skills */}
            <Card>
              <CardContent>
                <Typography variant="subtitle1" sx={{ fontWeight: 700, mb: 2 }}>
                  ✅ Detected Skills ({report.detectedSkills.length})
                </Typography>
                {report.detectedSkills.length === 0 ? (
                  <Alert severity="warning">
                    No skills found. Add skills to your profile to get better match scores.
                  </Alert>
                ) : (
                  <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.75 }}>
                    {report.detectedSkills.map((skill, idx) => (
                      <Chip
                        key={`detected-${skill}-${idx}`}
                        label={skill}
                        size="small"
                        color="success"
                        variant="outlined"
                        icon={<CheckCircleIcon />}
                      />
                    ))}
                  </Box>
                )}
              </CardContent>
            </Card>

            {/* Missing skills */}
            <Card>
              <CardContent>
                <Typography variant="subtitle1" sx={{ fontWeight: 700, mb: 1 }}>
                  ⚠️ Missing In-Demand Skills
                </Typography>
                <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
                  Top skills required by active jobs you don&apos;t have yet
                </Typography>
                {report.missingSkills.length === 0 ? (
                  <Alert severity="success">Great profile coverage — no major skill gaps detected!</Alert>
                ) : (
                  <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
                    {report.missingSkills.map((skill, idx) => (
                      <Box key={`missing-${skill.name}-${idx}`}>
                        <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 0.5 }}>
                          <Typography variant="body2" sx={{ fontWeight: 600 }}>
                            {skill.name}
                          </Typography>
                          <Typography variant="caption" color="text.secondary">
                            {skill.demand} job{skill.demand !== 1 ? 's' : ''}
                          </Typography>
                        </Box>
                        <LinearProgress
                          variant="determinate"
                          value={Math.min(100, Math.max(0, skill.demand * 10))}
                          color="warning"
                          sx={{ height: 6, borderRadius: 3 }}
                        />
                      </Box>
                    ))}
                  </Box>
                )}
              </CardContent>
            </Card>

            {/* Top job matches */}
            <Card>
              <CardContent>
                <Typography variant="subtitle1" sx={{ fontWeight: 700, mb: 2 }}>
                  🎯 Top Job Matches
                </Typography>
                {report.topMatches.length === 0 ? (
                  <Alert severity="info">
                    No job matches yet. Complete your profile and check back.
                  </Alert>
                ) : (
                  <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.5 }}>
                    {report.topMatches.map((job, i) => (
                      <Paper
                        key={job.id || `match-${i}`}
                        variant="outlined"
                        sx={{ p: 2, display: 'flex', alignItems: 'center', gap: 2, cursor: 'pointer', '&:hover': { bgcolor: 'action.hover' } }}
                        onClick={() => job.id && router.push(`/jobs/${job.id}`)}
                      >
                        <Avatar sx={{ bgcolor: 'primary.light', color: 'primary.dark', width: 40, height: 40, fontSize: 14, fontWeight: 800 }}>
                          {job.matchScore}%
                        </Avatar>
                        <Box sx={{ flex: 1, minWidth: 0 }}>
                          <Typography variant="subtitle2" sx={{ fontWeight: 700 }}>
                            {job.title}
                          </Typography>
                          <Typography variant="body2" color="text.secondary">
                            {job.company} · {job.location}
                          </Typography>
                        </Box>
                        <Box sx={{ minWidth: 80, textAlign: 'right' }}>
                          <LinearProgress
                            variant="determinate"
                            value={Math.min(100, Math.max(0, job.matchScore))}
                            sx={{ height: 6, borderRadius: 3, mb: 0.5 }}
                            color={job.matchScore >= 70 ? 'success' : job.matchScore >= 50 ? 'warning' : 'error'}
                          />
                          <Typography variant="caption" color="text.secondary">
                            Match
                          </Typography>
                        </Box>
                      </Paper>
                    ))}
                  </Box>
                )}
              </CardContent>
            </Card>

            {/* Recommendations */}
            <Card sx={{ border: '1px solid', borderColor: 'primary.light' }}>
              <CardContent>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 2 }}>
                  <TipsAndUpdatesIcon color="primary" />
                  <Typography variant="subtitle1" sx={{ fontWeight: 700 }}>
                    AI Recommendations
                  </Typography>
                </Box>
                <List dense>
                  {report.recommendations.map((rec, i) => (
                    <ListItem key={i} alignItems="flex-start" sx={{ px: 0 }}>
                      <ListItemIcon sx={{ minWidth: 32, mt: 0.5 }}>
                        <Avatar sx={{ width: 24, height: 24, bgcolor: 'primary.main', fontSize: 12, fontWeight: 800 }}>
                          {i + 1}
                        </Avatar>
                      </ListItemIcon>
                      <ListItemText
                        primary={rec}
                        slotProps={{ primary: { variant: 'body2' } as any }}
                      />
                    </ListItem>
                  ))}
                </List>
                <Divider sx={{ my: 2 }} />
                <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
                  <Button variant="contained" onClick={() => router.push('/profile')}>
                    Update Profile
                  </Button>
                  <Button variant="outlined" onClick={() => router.push('/jobs')}>
                    Browse Jobs
                  </Button>
                  <Button variant="outlined" onClick={() => router.push('/career-roadmap')}>
                    Career Roadmap
                  </Button>
                </Box>
              </CardContent>
            </Card>
          </Box>
        </Grid>
      </Grid>
    </AppShell>
  );
}
