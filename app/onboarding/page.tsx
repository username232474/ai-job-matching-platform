'use client';

import { useState, useCallback, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/contexts/AuthContext';
import {
  Box,
  Container,
  Typography,
  Button,
  TextField,
  Stepper,
  Step,
  StepLabel,
  Paper,
  Chip,
  LinearProgress,
  Alert,
  CircularProgress,
  MenuItem,
  Stack,
  IconButton,
} from '@mui/material';
import WorkIcon from '@mui/icons-material/Work';
import PsychologyIcon from '@mui/icons-material/Psychology';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import AddIcon from '@mui/icons-material/Add';
import CloseIcon from '@mui/icons-material/Close';
import AutoAwesomeIcon from '@mui/icons-material/AutoAwesome';

// ─── Step definitions ───────────────────────────────────────────────────────

const SEEKER_STEPS = [
  'Basic Profile',
  'Skills',
  'Job Preferences',
  'AI Processing',
];

const EMPLOYER_STEPS = [
  'Company Profile',
  'Company Details',
  'First Job',
  'AI Setup',
];

// ─── Common skill suggestions ────────────────────────────────────────────────

const SKILL_SUGGESTIONS = [
  'JavaScript', 'TypeScript', 'React', 'Node.js', 'Python', 'Java',
  'SQL', 'PostgreSQL', 'MongoDB', 'Docker', 'AWS', 'Git',
  'Next.js', 'Express', 'Django', 'Spring Boot', 'Figma', 'UI/UX',
  'Machine Learning', 'Data Analysis', 'Excel', 'Power BI',
];

// ─── Main onboarding page ─────────────────────────────────────────────────────

export default function OnboardingPage() {
  const { user, loading: authLoading } = useAuth();
  const router = useRouter();
  const [step, setStep] = useState(0);
  const [stepLoaded, setStepLoaded] = useState(false); // true once we've fetched persisted step
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [aiProcessing, setAiProcessing] = useState(false);
  const [aiDone, setAiDone] = useState(false);

  // Job seeker fields
  const [bio, setBio] = useState('');
  const [location, setLocation] = useState('');
  const [phone, setPhone] = useState('');
  const [skills, setSkills] = useState<string[]>([]);
  const [skillInput, setSkillInput] = useState('');
  const [jobType, setJobType] = useState('');
  const [workMode, setWorkMode] = useState('');
  const [experienceLevel, setExperienceLevel] = useState('');
  const [salaryMin, setSalaryMin] = useState('');
  const [salaryMax, setSalaryMax] = useState('');

  // Employer fields
  const [companyName, setCompanyName] = useState('');
  const [companySize, setCompanySize] = useState('');
  const [industry, setIndustry] = useState('');
  const [companyLocation, setCompanyLocation] = useState('');
  const [jobTitle, setJobTitle] = useState('');
  const [jobDescription, setJobDescription] = useState('');

  // Redirect if unauthenticated
  useEffect(() => {
    if (!authLoading && !user) router.push('/login');
  }, [user, authLoading, router]);

  // Resume from last persisted step
  useEffect(() => {
    if (!user || authLoading) return;
    fetch('/api/onboarding', { credentials: 'include' })
      .then((r) => r.json())
      .then((d) => {
        // If already completed, skip straight to dashboard
        if (d.onboardingCompleted) {
          router.push('/dashboard');
          return;
        }
        if (typeof d.onboardingStep === 'number' && d.onboardingStep > 0) {
          setStep(d.onboardingStep);
        }
      })
      .catch(() => {})
      .finally(() => setStepLoaded(true));
  }, [user, authLoading, router]);

  if (authLoading || !user || !stepLoaded) return null;

  const isSeeker = user.role.toLowerCase().includes('seeker') ||
    user.role.toLowerCase().includes('candidate') ||
    user.role === 'job_seeker';
  const steps = isSeeker ? SEEKER_STEPS : EMPLOYER_STEPS;
  const totalSteps = steps.length;
  const progress = ((step + 1) / totalSteps) * 100;

  // ── Add skill ──────────────────────────────────────────────────────────────
  const addSkill = useCallback((name: string) => {
    const trimmed = name.trim();
    if (trimmed && !skills.includes(trimmed)) {
      setSkills((prev) => [...prev, trimmed]);
    }
    setSkillInput('');
  }, [skills]);

  const removeSkill = useCallback((name: string) => {
    setSkills((prev) => prev.filter((s) => s !== name));
  }, []);

  // ── Persist step to DB ─────────────────────────────────────────────────────
  const persistStep = useCallback(async (nextStep: number, completed = false) => {
    try {
      await fetch('/api/onboarding', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ step: nextStep, completed }),
      });
    } catch {
      // Non-fatal — UI continues regardless
    }
  }, []);

  // ── Trigger AI embeddings for partial exits ────────────────────────────────
  const triggerEmbedding = useCallback(async () => {
    try {
      await fetch('/api/profile', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ bio, location }),
      });
    } catch {
      // Non-fatal
    }
  }, [bio, location]);

  // ── Save step data ─────────────────────────────────────────────────────────
  const saveStepData = useCallback(async () => {
    setSaving(true);
    setError('');
    try {
      if (isSeeker) {
        if (step === 0) {
          // Save basic profile
          await fetch('/api/profile', {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            credentials: 'include',
            body: JSON.stringify({ bio, location, phone }),
          });
          await persistStep(1);
        } else if (step === 1) {
          // Save skills
          for (const skillName of skills) {
            await fetch('/api/skills', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              credentials: 'include',
              body: JSON.stringify({ skillName, proficiency: 'intermediate', yearsOfExperience: 1 }),
            });
          }
          await persistStep(2);
        } else if (step === 2) {
          // Save preferences
          await fetch('/api/profile', {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            credentials: 'include',
            body: JSON.stringify({
              bio, location, phone, jobType, workMode, experienceLevel,
              salaryMin: salaryMin ? parseFloat(salaryMin) : undefined,
              salaryMax: salaryMax ? parseFloat(salaryMax) : undefined,
            }),
          });
          await persistStep(3);
        } else if (step === 3) {
          // AI processing — generate embeddings
          setAiProcessing(true);
          await fetch('/api/profile', {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            credentials: 'include',
            body: JSON.stringify({ bio, location }),
          });
          // Trigger embedding refresh via matching score API
          const jobsRes = await fetch('/api/jobs?pageSize=1', { credentials: 'include' });
          const jobsData = await jobsRes.json();
          if (jobsData.jobs?.[0]?.id) {
            await fetch(`/api/matching/score?jobId=${jobsData.jobs[0].id}`, { credentials: 'include' });
          }
          // Persist completion flag before redirecting
          await persistStep(4, true);
          setAiProcessing(false);
          setAiDone(true);
          await new Promise((r) => setTimeout(r, 1500));
          router.push('/dashboard');
          return;
        }
      } else {
        // Employer steps
        if (step === 0) {
          await fetch('/api/profile', {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            credentials: 'include',
            body: JSON.stringify({ companyName, location: companyLocation }),
          });
          await persistStep(1);
        } else if (step === 1) {
          await fetch('/api/profile', {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            credentials: 'include',
            body: JSON.stringify({ companyName, companySize, industry, location: companyLocation }),
          });
          await persistStep(2);
        } else if (step === 2) {
          if (jobTitle && jobDescription) {
            await fetch('/api/jobs', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              credentials: 'include',
              body: JSON.stringify({
                title: jobTitle,
                description: jobDescription,
                companyName,
                location: companyLocation,
                jobType: 'full-time',
                experienceLevel: 'mid',
              }),
            });
          }
          await persistStep(3);
        } else if (step === 3) {
          setAiProcessing(true);
          await new Promise((r) => setTimeout(r, 2000));
          // Persist completion before redirecting
          await persistStep(4, true);
          setAiProcessing(false);
          setAiDone(true);
          await new Promise((r) => setTimeout(r, 1200));
          router.push('/employer/jobs');
          return;
        }
      }

      setStep((s) => s + 1);
    } catch {
      setError('Failed to save. Please try again.');
    } finally {
      setSaving(false);
    }
  }, [step, isSeeker, bio, location, phone, skills, jobType, workMode, experienceLevel,
    salaryMin, salaryMax, companyName, companySize, industry, companyLocation, jobTitle, jobDescription,
    router, persistStep]);

  // ─── Render step content ───────────────────────────────────────────────────

  const renderSeekerStep = () => {
    switch (step) {
      case 0:
        return (
          <Box>
            <Typography variant="h6" sx={{ fontWeight: 700, mb: 1 }}>
              Tell us about yourself
            </Typography>
            <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
              This helps our AI understand your background and find better matches.
            </Typography>
            <Stack spacing={2}>
              <TextField
                label="Your location" placeholder="e.g. Addis Ababa, Ethiopia"
                value={location} onChange={(e) => setLocation(e.target.value)} fullWidth
              />
              <TextField
                label="Phone number" placeholder="+251 9xx xxx xxx"
                value={phone} onChange={(e) => setPhone(e.target.value)} fullWidth
              />
              <TextField
                label="Short bio" placeholder="e.g. Software engineer with 3 years of experience in React and Node.js..."
                value={bio} onChange={(e) => setBio(e.target.value)}
                multiline rows={3} fullWidth
              />
            </Stack>
          </Box>
        );
      case 1:
        return (
          <Box>
            <Typography variant="h6" sx={{ fontWeight: 700, mb: 1 }}>
              Add your skills
            </Typography>
            <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
              The more skills you add, the better your AI match scores. Add at least 3.
            </Typography>
            <Box sx={{ display: 'flex', gap: 1, mb: 2 }}>
              <TextField
                label="Add a skill" placeholder="e.g. React, Python, SQL..."
                value={skillInput}
                onChange={(e) => setSkillInput(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && addSkill(skillInput)}
                size="small" sx={{ flexGrow: 1 }}
              />
              <Button variant="outlined" onClick={() => addSkill(skillInput)} disabled={!skillInput.trim()}>
                <AddIcon />
              </Button>
            </Box>
            <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1, mb: 3 }}>
              {skills.map((s) => (
                <Chip key={s} label={s} onDelete={() => removeSkill(s)} color="primary" />
              ))}
            </Box>
            <Typography variant="caption" color="text.secondary" sx={{ mb: 1, display: 'block' }}>
              Quick add popular skills:
            </Typography>
            <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.5 }}>
              {SKILL_SUGGESTIONS.filter((s) => !skills.includes(s)).slice(0, 12).map((s) => (
                <Chip key={s} label={s} size="small" onClick={() => addSkill(s)}
                  sx={{ cursor: 'pointer', '&:hover': { bgcolor: 'primary.light', color: 'white' } }}
                />
              ))}
            </Box>
          </Box>
        );
      case 2:
        return (
          <Box>
            <Typography variant="h6" sx={{ fontWeight: 700, mb: 1 }}>
              Set your job preferences
            </Typography>
            <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
              These preferences filter your AI job recommendations.
            </Typography>
            <Stack spacing={2}>
              <TextField select label="Experience level" value={experienceLevel}
                onChange={(e) => setExperienceLevel(e.target.value)} fullWidth>
                {['entry', 'mid', 'senior', 'lead'].map((v) => (
                  <MenuItem key={v} value={v}>{v.charAt(0).toUpperCase() + v.slice(1)}</MenuItem>
                ))}
              </TextField>
              <TextField select label="Job type" value={jobType}
                onChange={(e) => setJobType(e.target.value)} fullWidth>
                {['full-time', 'part-time', 'contract', 'remote'].map((v) => (
                  <MenuItem key={v} value={v}>{v}</MenuItem>
                ))}
              </TextField>
              <TextField select label="Work mode" value={workMode}
                onChange={(e) => setWorkMode(e.target.value)} fullWidth>
                {['onsite', 'hybrid', 'remote'].map((v) => (
                  <MenuItem key={v} value={v}>{v}</MenuItem>
                ))}
              </TextField>
              <Stack direction="row" spacing={2}>
                <TextField label="Min salary (ETB)" type="number"
                  value={salaryMin} onChange={(e) => setSalaryMin(e.target.value)} fullWidth />
                <TextField label="Max salary (ETB)" type="number"
                  value={salaryMax} onChange={(e) => setSalaryMax(e.target.value)} fullWidth />
              </Stack>
            </Stack>
          </Box>
        );
      case 3:
        return (
          <Box sx={{ textAlign: 'center', py: 2 }}>
            {aiProcessing ? (
              <>
                <CircularProgress size={64} sx={{ mb: 3, color: 'primary.main' }} />
                <Typography variant="h6" sx={{ fontWeight: 700, mb: 1 }}>
                  AI is processing your profile...
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  Generating semantic embeddings • Calculating match scores • Creating recommendations
                </Typography>
              </>
            ) : aiDone ? (
              <>
                <CheckCircleIcon sx={{ fontSize: 64, color: 'success.main', mb: 2 }} />
                <Typography variant="h6" sx={{ fontWeight: 700 }}>
                  Profile ready! Redirecting to dashboard...
                </Typography>
              </>
            ) : (
              <>
                <AutoAwesomeIcon sx={{ fontSize: 64, color: 'primary.main', mb: 2 }} />
                <Typography variant="h6" sx={{ fontWeight: 700, mb: 1 }}>
                  Ready to activate your AI profile
                </Typography>
                <Typography variant="body2" color="text.secondary" sx={{ mb: 3, maxWidth: 400, mx: 'auto' }}>
                  Click "Generate AI Profile" and our system will:
                </Typography>
                {[
                  '✦ Generate your semantic embedding vector',
                  '✦ Calculate match scores against all active jobs',
                  '✦ Create personalized recommendations',
                  '✦ Build your career roadmap',
                ].map((item) => (
                  <Typography key={item} variant="body2" sx={{ mb: 0.5 }}>{item}</Typography>
                ))}
              </>
            )}
          </Box>
        );
      default:
        return null;
    }
  };

  const renderEmployerStep = () => {
    switch (step) {
      case 0:
        return (
          <Box>
            <Typography variant="h6" sx={{ fontWeight: 700, mb: 1 }}>Company profile</Typography>
            <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
              Tell candidates about your company.
            </Typography>
            <Stack spacing={2}>
              <TextField label="Company name" value={companyName}
                onChange={(e) => setCompanyName(e.target.value)} fullWidth required />
              <TextField label="Company location" placeholder="e.g. Addis Ababa, Ethiopia"
                value={companyLocation} onChange={(e) => setCompanyLocation(e.target.value)} fullWidth />
            </Stack>
          </Box>
        );
      case 1:
        return (
          <Box>
            <Typography variant="h6" sx={{ fontWeight: 700, mb: 1 }}>Company details</Typography>
            <Stack spacing={2}>
              <TextField select label="Company size" value={companySize}
                onChange={(e) => setCompanySize(e.target.value)} fullWidth>
                {['1-10', '11-50', '51-200', '201-500', '500+'].map((v) => (
                  <MenuItem key={v} value={v}>{v} employees</MenuItem>
                ))}
              </TextField>
              <TextField label="Industry" placeholder="e.g. Technology, Finance, Healthcare"
                value={industry} onChange={(e) => setIndustry(e.target.value)} fullWidth />
            </Stack>
          </Box>
        );
      case 2:
        return (
          <Box>
            <Typography variant="h6" sx={{ fontWeight: 700, mb: 1 }}>Post your first job</Typography>
            <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
              Optional — you can skip this and post jobs later from /jobs/create
            </Typography>
            <Stack spacing={2}>
              <TextField label="Job title" placeholder="e.g. Senior React Developer"
                value={jobTitle} onChange={(e) => setJobTitle(e.target.value)} fullWidth />
              <TextField label="Job description" multiline rows={4}
                placeholder="Describe the role, responsibilities, and requirements..."
                value={jobDescription} onChange={(e) => setJobDescription(e.target.value)} fullWidth />
            </Stack>
          </Box>
        );
      case 3:
        return (
          <Box sx={{ textAlign: 'center', py: 2 }}>
            {aiProcessing ? (
              <>
                <CircularProgress size={64} sx={{ mb: 3 }} />
                <Typography variant="h6" sx={{ fontWeight: 700 }}>Setting up AI candidate ranking...</Typography>
              </>
            ) : aiDone ? (
              <>
                <CheckCircleIcon sx={{ fontSize: 64, color: 'success.main', mb: 2 }} />
                <Typography variant="h6" sx={{ fontWeight: 700 }}>Setup complete! Redirecting...</Typography>
              </>
            ) : (
              <>
                <AutoAwesomeIcon sx={{ fontSize: 64, color: 'primary.main', mb: 2 }} />
                <Typography variant="h6" sx={{ fontWeight: 700, mb: 1 }}>Enable AI candidate ranking</Typography>
                <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
                  Our AI will automatically rank applicants by match score so you see the best candidates first.
                </Typography>
              </>
            )}
          </Box>
        );
      default:
        return null;
    }
  };

  const getNextLabel = () => {
    if (step === totalSteps - 1) {
      return isSeeker ? 'Generate AI Profile' : 'Enable AI Ranking';
    }
    if (step === 2 && !isSeeker && !jobTitle) return 'Skip & Continue';
    return 'Continue';
  };

  return (
    <Box sx={{ minHeight: '100vh', bgcolor: '#f8fafc' }}>
      {/* Header */}
      <Box sx={{ bgcolor: 'white', borderBottom: '1px solid #e2e8f0', px: 3, py: 2, display: 'flex', alignItems: 'center', gap: 1.5 }}>
        <WorkIcon sx={{ color: '#4f46e5', fontSize: 28 }} />
        <Typography variant="h6" sx={{ fontWeight: 800, color: '#1e293b' }}>AI Job Match</Typography>
        <Box sx={{ flexGrow: 1 }} />
        <Button size="small" color="inherit" onClick={async () => {
          // Persist current step so the user can resume later, then trigger embedding for partial data
          await persistStep(step);
          if (isSeeker && step > 0) await triggerEmbedding();
          router.push('/dashboard');
        }}>
          Skip setup
        </Button>
      </Box>

      <Container maxWidth="sm" sx={{ py: 6 }}>
        {/* Progress */}
        <Box sx={{ mb: 4 }}>
          <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 1 }}>
            <Typography variant="caption" color="text.secondary">
              Step {step + 1} of {totalSteps}
            </Typography>
            <Typography variant="caption" color="primary" sx={{ fontWeight: 600 }}>
              {Math.round(progress)}% complete
            </Typography>
          </Box>
          <LinearProgress variant="determinate" value={progress}
            sx={{ height: 6, borderRadius: 3, bgcolor: '#e2e8f0' }} />
        </Box>

        {/* Stepper */}
        <Stepper activeStep={step} sx={{ mb: 4 }} alternativeLabel>
          {steps.map((label) => (
            <Step key={label}>
              <StepLabel>{label}</StepLabel>
            </Step>
          ))}
        </Stepper>

        {/* Step content */}
        <Paper sx={{ p: 4, borderRadius: 3, border: '1px solid #e2e8f0' }}>
          {error && <Alert severity="error" sx={{ mb: 3 }} onClose={() => setError('')}>{error}</Alert>}

          {isSeeker ? renderSeekerStep() : renderEmployerStep()}

          <Box sx={{ display: 'flex', justifyContent: 'space-between', mt: 4 }}>
            <Button
              variant="outlined" onClick={async () => {
                if (step > 0) {
                  setStep((s) => s - 1);
                } else {
                  // step 0 — persist current step before leaving
                  await persistStep(0);
                  if (isSeeker) await triggerEmbedding();
                  router.push('/dashboard');
                }
              }}
              disabled={saving || aiProcessing}
            >
              {step === 0 ? 'Skip' : 'Back'}
            </Button>
            <Button
              variant="contained"
              onClick={saveStepData}
              disabled={saving || aiProcessing}
              startIcon={saving ? <CircularProgress size={16} color="inherit" /> : undefined}
              sx={{ background: 'linear-gradient(135deg, #4f46e5, #7c3aed)', px: 4 }}
            >
              {saving ? 'Saving...' : getNextLabel()}
            </Button>
          </Box>
        </Paper>
      </Container>
    </Box>
  );
}
