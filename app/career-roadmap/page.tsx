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
  Stepper,
  Step,
  StepLabel,
  StepContent,
  Button,
  CircularProgress,
  Alert,
  Divider,
  List,
  ListItem,
  ListItemIcon,
  ListItemText,
  Paper,
} from '@mui/material';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import RadioButtonUncheckedIcon from '@mui/icons-material/RadioButtonUnchecked';
import SchoolIcon from '@mui/icons-material/School';
import TrendingUpIcon from '@mui/icons-material/TrendingUp';
import AttachMoneyIcon from '@mui/icons-material/AttachMoney';
import AccessTimeIcon from '@mui/icons-material/AccessTime';
import OpenInNewIcon from '@mui/icons-material/OpenInNew';
import StarIcon from '@mui/icons-material/Star';
import { brandGradient } from '@frontend/lib/theme/brand';

interface CareerStage {
  level: string;
  yearsRange: string;
  salaryRange: string;
  salaryMin: number;
  salaryMax: number | null;
  description: string;
  requiredSkills: string[];
  timeToReach: string;
  courses: { title: string; platform: string; url: string }[];
}

const CAREER_STAGES: CareerStage[] = [
  {
    level: 'Entry Level',
    yearsRange: '0–2 years',
    salaryRange: '15,000 – 30,000 ETB',
    salaryMin: 15000,
    salaryMax: 30000,
    description: 'Getting started in your career. Focus on building foundational technical skills and delivering on assigned tasks.',
    requiredSkills: ['HTML/CSS', 'JavaScript basics', 'Git', 'Problem solving', 'Communication'],
    timeToReach: 'You are here',
    courses: [
      { title: 'The Web Developer Bootcamp', platform: 'Udemy', url: 'https://www.udemy.com/course/the-web-developer-bootcamp/' },
      { title: 'CS50: Introduction to Computer Science', platform: 'Coursera', url: 'https://www.coursera.org/learn/cs50' },
    ],
  },
  {
    level: 'Mid Level',
    yearsRange: '2–4 years',
    salaryRange: '30,000 – 60,000 ETB',
    salaryMin: 30000,
    salaryMax: 60000,
    description: 'Independently delivering features and mentoring juniors. Deep expertise in 1–2 core technologies.',
    requiredSkills: ['React/Node.js', 'REST APIs', 'SQL', 'Testing', 'Agile/Scrum', 'Code review'],
    timeToReach: '1–2 years',
    courses: [
      { title: 'Full Stack Open', platform: 'Coursera', url: 'https://fullstackopen.com' },
      { title: 'Node.js Developer Course', platform: 'Udemy', url: 'https://www.udemy.com/course/the-complete-nodejs-developer-course-2/' },
    ],
  },
  {
    level: 'Senior Level',
    yearsRange: '4–7 years',
    salaryRange: '60,000 – 100,000 ETB',
    salaryMin: 60000,
    salaryMax: 100000,
    description: 'Owning complex systems and influencing technical direction. Deep knowledge of architecture patterns.',
    requiredSkills: ['System design', 'Cloud (AWS/GCP)', 'CI/CD', 'Performance tuning', 'Mentoring', 'TypeScript'],
    timeToReach: '2–3 years',
    courses: [
      { title: 'System Design for Developers', platform: 'Udemy', url: 'https://www.udemy.com/course/system-design-a-comprehensive-guide/' },
      { title: 'AWS Certified Developer', platform: 'Coursera', url: 'https://www.coursera.org/learn/aws-certified-developer-associate' },
    ],
  },
  {
    level: 'Lead / Manager',
    yearsRange: '7–10 years',
    salaryRange: '100,000 – 150,000 ETB',
    salaryMin: 100000,
    salaryMax: 150000,
    description: 'Leading teams, running projects, and aligning technical work with business goals.',
    requiredSkills: ['Team leadership', 'Project management', 'Stakeholder comm.', 'Roadmap planning', 'Hiring', 'Budgeting'],
    timeToReach: '3–4 years',
    courses: [
      { title: 'Engineering Management', platform: 'Coursera', url: 'https://www.coursera.org/learn/engineering-leadership' },
      { title: 'Tech Lead Masterclass', platform: 'Udemy', url: 'https://www.udemy.com/course/tech-lead/' },
    ],
  },
  {
    level: 'Architect / Director',
    yearsRange: '10+ years',
    salaryRange: '150,000+ ETB',
    salaryMin: 150000,
    salaryMax: null,
    description: 'Setting technical vision across the organization. Driving innovation, culture, and long-term strategy.',
    requiredSkills: ['Enterprise architecture', 'Distributed systems', 'FinTech/Data', 'Org design', 'Executive comm.', 'Strategic thinking'],
    timeToReach: '3–5 years',
    courses: [
      { title: 'Software Architecture & Design', platform: 'Udemy', url: 'https://www.udemy.com/course/software-architect-bootcamp/' },
      { title: 'CTO Masterclass', platform: 'Coursera', url: 'https://www.coursera.org/learn/cto' },
    ],
  },
];

function detectCurrentLevel(expCount: number, skillsCount: number): number {
  // Very rough heuristic — combine experience entries + skill richness
  const totalSignal = expCount * 2 + skillsCount * 0.5;
  if (totalSignal < 3) return 0;
  if (totalSignal < 7) return 1;
  if (totalSignal < 12) return 2;
  if (totalSignal < 18) return 3;
  return 4;
}

export default function CareerRoadmapPage() {
  const { user, loading: authLoading } = useAuth();
  const router = useRouter();

  const [profileData, setProfileData] = useState<any>(null);
  const [loadingProfile, setLoadingProfile] = useState(true);
  const [activeStep, setActiveStep] = useState(0);
  const [currentLevel, setCurrentLevel] = useState(0);

  useEffect(() => {
    if (!authLoading && !user) {
      router.replace('/login');
    }
  }, [user, authLoading, router]);

  useEffect(() => {
    if (!user) return;
    fetch('/api/profile', { credentials: 'include' })
      .then((r) => r.json())
      .then((data) => {
        setProfileData(data);
        const expCount = (data.workExperience ?? []).length;
        const skillsCount = (data.skills ?? []).length;
        const lvl = detectCurrentLevel(expCount, skillsCount);
        setCurrentLevel(lvl);
        setActiveStep(lvl);
      })
      .catch(() => {})
      .finally(() => setLoadingProfile(false));
  }, [user]);

  if (authLoading || loadingProfile) {
    return (
      <AppShell>
        <Box sx={{ display: 'flex', justifyContent: 'center', mt: 8 }}>
          <CircularProgress />
        </Box>
      </AppShell>
    );
  }

  if (!user) return null;

  const nextStage = CAREER_STAGES[currentLevel + 1] ?? null;
  const userSkills: string[] = (profileData?.skills ?? []).map((s: any) =>
    (s.name as string).toLowerCase()
  );

  const missingSkillsForNext = nextStage
    ? nextStage.requiredSkills.filter(
        (sk) => !userSkills.some((us) => us.includes(sk.toLowerCase().split('/')[0]))
      )
    : [];

  return (
    <AppShell>
      {/* Hero */}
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
          <TrendingUpIcon sx={{ fontSize: 32 }} />
          <Typography variant="h4" sx={{ fontWeight: 800 }}>
            Your Career Roadmap
          </Typography>
        </Box>
        <Typography variant="h6" sx={{ opacity: 0.9, fontWeight: 400 }}>
          AI-powered path from where you are to where you want to be
        </Typography>
        <Box sx={{ mt: 2, display: 'flex', gap: 2, flexWrap: 'wrap' }}>
          <Chip
            icon={<StarIcon />}
            label={`Current: ${CAREER_STAGES[currentLevel].level}`}
            sx={{ bgcolor: 'rgba(255,255,255,0.2)', color: '#fff', fontWeight: 700 }}
          />
          {nextStage && (
            <Chip
              icon={<TrendingUpIcon />}
              label={`Next: ${nextStage.level} (${nextStage.timeToReach})`}
              sx={{ bgcolor: 'rgba(255,255,255,0.15)', color: '#fff' }}
            />
          )}
        </Box>
      </Box>

      <Grid container spacing={3}>
        {/* Left: Stepper */}
        <Grid size={{ xs: 12, md: 7 }}>
          <Paper sx={{ p: 3 }}>
            <Typography variant="h6" sx={{ fontWeight: 700, mb: 2 }}>
              Career Progression Path
            </Typography>
            <Stepper activeStep={activeStep} orientation="vertical">
              {CAREER_STAGES.map((stage, idx) => {
                const isCurrent = idx === currentLevel;
                const isPast = idx < currentLevel;
                const isFuture = idx > currentLevel;

                return (
                  <Step key={stage.level} expanded={isCurrent || idx === activeStep} completed={isPast}>
                    <StepLabel
                      onClick={() => setActiveStep(idx)}
                      sx={{ cursor: 'pointer' }}
                      icon={
                        isPast ? (
                          <CheckCircleIcon color="success" />
                        ) : isCurrent ? (
                          <StarIcon color="primary" />
                        ) : (
                          <RadioButtonUncheckedIcon color="disabled" />
                        )
                      }
                    >
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, flexWrap: 'wrap' }}>
                        <Typography
                          variant="subtitle1"
                          sx={{ fontWeight: isCurrent ? 800 : 600, color: isFuture ? 'text.disabled' : 'inherit' }}
                        >
                          {stage.level}
                        </Typography>
                        <Typography variant="caption" color="text.secondary">
                          {stage.yearsRange}
                        </Typography>
                        {isCurrent && (
                          <Chip size="small" label="You are here" color="primary" sx={{ fontWeight: 700 }} />
                        )}
                      </Box>
                    </StepLabel>
                    <StepContent>
                      <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
                        {stage.description}
                      </Typography>

                      {/* Salary */}
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5, mb: 2 }}>
                        <AttachMoneyIcon sx={{ fontSize: 18, color: 'success.main' }} />
                        <Typography variant="body2" color="success.main" sx={{ fontWeight: 700 }}>
                          {stage.salaryRange} / month
                        </Typography>
                      </Box>

                      {/* Time to reach */}
                      {!isCurrent && (
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5, mb: 2 }}>
                          <AccessTimeIcon sx={{ fontSize: 18, color: 'text.secondary' }} />
                          <Typography variant="body2" color="text.secondary">
                            Estimated time to reach: <strong>{stage.timeToReach}</strong>
                          </Typography>
                        </Box>
                      )}

                      {/* Skills */}
                      <Typography variant="body2" sx={{ fontWeight: 700, mb: 1 }}>
                        Key skills at this level:
                      </Typography>
                      <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.5, mb: 2 }}>
                        {stage.requiredSkills.map((sk) => {
                          const have = userSkills.some((us) =>
                            us.includes(sk.toLowerCase().split('/')[0])
                          );
                          return (
                            <Chip
                              key={sk}
                              label={sk}
                              size="small"
                              color={have ? 'success' : 'default'}
                              variant={have ? 'filled' : 'outlined'}
                              icon={have ? <CheckCircleIcon /> : undefined}
                            />
                          );
                        })}
                      </Box>

                      {/* Courses */}
                      <Typography variant="body2" sx={{ fontWeight: 700, mb: 1 }}>
                        Recommended courses:
                      </Typography>
                      <Box sx={{ display: 'flex', flexDirection: 'column', gap: 0.5 }}>
                        {stage.courses.map((c) => (
                          <Button
                            key={c.url}
                            variant="outlined"
                            size="small"
                            endIcon={<OpenInNewIcon />}
                            href={c.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            sx={{ justifyContent: 'flex-start', textAlign: 'left' }}
                          >
                            <Box>
                              <Typography variant="caption" sx={{ display: 'block', fontWeight: 700 }}>
                                {c.title}
                              </Typography>
                              <Typography variant="caption" color="text.secondary">
                                {c.platform}
                              </Typography>
                            </Box>
                          </Button>
                        ))}
                      </Box>
                    </StepContent>
                  </Step>
                );
              })}
            </Stepper>
          </Paper>
        </Grid>

        {/* Right: Summary cards */}
        <Grid size={{ xs: 12, md: 5 }}>
          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
            {/* Current stage card */}
            <Card sx={{ border: '2px solid', borderColor: 'primary.main' }}>
              <CardContent>
                <Typography variant="subtitle2" color="primary" sx={{ fontWeight: 700, mb: 1 }}>
                  YOUR CURRENT STAGE
                </Typography>
                <Typography variant="h5" sx={{ fontWeight: 800, mb: 0.5 }}>
                  {CAREER_STAGES[currentLevel].level}
                </Typography>
                <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
                  {CAREER_STAGES[currentLevel].yearsRange} experience
                </Typography>
                <Divider sx={{ mb: 2 }} />
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1 }}>
                  <AttachMoneyIcon color="success" fontSize="small" />
                  <Typography variant="body2" sx={{ fontWeight: 600 }}>
                    {CAREER_STAGES[currentLevel].salaryRange} / month
                  </Typography>
                </Box>
                <Typography variant="caption" color="text.secondary">
                  Profile: {(profileData?.skills ?? []).length} skills ·{' '}
                  {(profileData?.workExperience ?? []).length} experience entries
                </Typography>
              </CardContent>
            </Card>

            {/* Next stage */}
            {nextStage && (
              <Card>
                <CardContent>
                  <Typography variant="subtitle2" color="text.secondary" sx={{ fontWeight: 700, mb: 1 }}>
                    NEXT MILESTONE
                  </Typography>
                  <Typography variant="h6" sx={{ fontWeight: 700, mb: 1 }}>
                    {nextStage.level}
                  </Typography>
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5, mb: 1 }}>
                    <AccessTimeIcon fontSize="small" color="action" />
                    <Typography variant="body2" color="text.secondary">
                      Est. {nextStage.timeToReach} to reach
                    </Typography>
                  </Box>
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5, mb: 2 }}>
                    <AttachMoneyIcon fontSize="small" color="success" />
                    <Typography variant="body2" color="success.main" sx={{ fontWeight: 600 }}>
                      {nextStage.salaryRange} / month
                    </Typography>
                  </Box>
                  {missingSkillsForNext.length > 0 && (
                    <>
                      <Typography variant="body2" sx={{ fontWeight: 700, mb: 1 }}>
                        Skills to learn next:
                      </Typography>
                      <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.5 }}>
                        {missingSkillsForNext.slice(0, 4).map((sk) => (
                          <Chip key={sk} label={sk} size="small" color="warning" variant="outlined" />
                        ))}
                      </Box>
                    </>
                  )}
                </CardContent>
              </Card>
            )}

            {/* Skills gap progress */}
            {nextStage && (
              <Card>
                <CardContent>
                  <Typography variant="subtitle2" sx={{ fontWeight: 700, mb: 2 }}>
                    READINESS FOR {nextStage.level.toUpperCase()}
                  </Typography>
                  {(() => {
                    const total = nextStage.requiredSkills.length;
                    const matched = nextStage.requiredSkills.filter((sk) =>
                      userSkills.some((us) => us.includes(sk.toLowerCase().split('/')[0]))
                    ).length;
                    const pct = total > 0 ? Math.round((matched / total) * 100) : 0;
                    return (
                      <>
                        <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 1 }}>
                          <Typography variant="body2">Skill readiness</Typography>
                          <Typography variant="body2" sx={{ fontWeight: 700 }}>
                            {pct}%
                          </Typography>
                        </Box>
                        <LinearProgress
                          variant="determinate"
                          value={pct}
                          sx={{ height: 8, borderRadius: 4, mb: 2 }}
                          color={pct >= 60 ? 'success' : pct >= 30 ? 'warning' : 'error'}
                        />
                        <Typography variant="caption" color="text.secondary">
                          {matched} of {total} required skills in your profile
                        </Typography>
                      </>
                    );
                  })()}
                </CardContent>
              </Card>
            )}

            {/* CTA */}
            <Card sx={{ background: 'linear-gradient(135deg, #f8fafc, #e0e7ff)' }}>
              <CardContent>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1 }}>
                  <SchoolIcon color="primary" />
                  <Typography variant="subtitle2" sx={{ fontWeight: 700 }}>
                    Skills to learn
                  </Typography>
                </Box>
                <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
                  {missingSkillsForNext.length > 0
                    ? `Add ${missingSkillsForNext.slice(0, 3).join(', ')} to accelerate your career.`
                    : 'Keep adding skills to your profile for better recommendations.'}
                </Typography>
                <Button
                  variant="contained"
                  fullWidth
                  onClick={() => router.push('/profile')}
                >
                  Update My Skills
                </Button>
              </CardContent>
            </Card>

            {/* Resume intelligence link */}
            <Alert severity="info" sx={{ borderRadius: 2 }}>
              <Typography variant="body2">
                Get a full AI analysis of your resume and skill gaps.{' '}
                <Button
                  size="small"
                  onClick={() => router.push('/profile/resume-report')}
                  sx={{ p: 0, minWidth: 0, verticalAlign: 'baseline' }}
                >
                  View resume report →
                </Button>
              </Typography>
            </Alert>
          </Box>
        </Grid>
      </Grid>
    </AppShell>
  );
}
