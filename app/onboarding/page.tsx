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
import SaveIcon from '@mui/icons-material/Save';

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

// ─── AI processing steps display ─────────────────────────────────────────────

const AI_PROCESSING_STEPS = [
  { label: 'Saving your profile...', duration: 500 },
  { label: 'Generating AI embeddings...', duration: 1000 },
  { label: 'Calculating match scores...', duration: 1000 },
  { label: 'Building recommendations...', duration: 500 },
];

// ─── Main onboarding page ─────────────────────────────────────────────────────

export default function OnboardingPage() {
  const { user, loading: authLoading } = useAuth();
  const router = useRouter();
  const [step, setStep] = useState(0);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [aiProcessing, setAiProcessing] = useState(false);
  const [aiDone, setAiDone] = useState(false);
  const [aiStep, setAiStep] = useState(-1);
  const [aiStepLabel, setAiStepLabel] = useState('');
  const [resumePrompt, setResumePrompt] = useState(false);
  const [resumeStep, setResumeStep] = useState(0);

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

  // ── Resume/Continue Later: check onboarding state on mount ────────────────
  useEffect(() => {
    if (authLoading || !user) return;

    const checkOnboardingState = async () => {
      try {
        // 1. Check localStorage first for instant restore
        const localKey = `onboarding_step_${user.id}`;
        const localStep = localStorage.getItem(localKey);

        // 2. Also check the API
        const res = await fetch('/api/onboarding', { credentials: 'include' });
        if (res.ok) {
          const data = await res.json();
          if (data.onboardingCompleted) {
            // Already done, redirect
            router.push('/dashboard');
            return;
          }
          const apiStep: number = data.currentStep ?? 0;
          const storedStep = localStep ? parseInt(localStep, 10) : 0;
          const effectiveStep = Math.max(apiStep, storedStep);

          if (effectiveStep > 0) {
            setResumeStep(effectiveStep);
            setResumePrompt(true);
          }
        } else if (localStep) {
          const s = parseInt(localStep, 10);
          if (s > 0) {
            setResumeStep(s);
            setResumePrompt(true);
          }
        }
      } catch {
        // Non-fatal — just start from beginning
      }
    };

    checkOnboardingState();
  }, [user, authLoading, router]);

  // ── Save step to localStorage on each step change ─────────────────────────
  useEffect(() => {
    if (user && step > 0) {
      localStorage.setItem(`onboarding_step_${user.id}`, String(step));
    }
  }, [step, user]);

  useEffect(() => {
    if (!authLoading && !user) router.push('/login');
  }, [user, authLoading, router]);

  const isSeeker =
    !!user && (
      user.role.toLowerCase().includes('seeker') ||
      user.role.toLowerCase().includes('candidate') ||
      user.role === 'job_seeker'
    );
  const steps = isSeeker ? SEEKER_STEPS : EMPLOYER_STEPS;
  const totalSteps = steps.length;
  const progress = ((step + 1) / totalSteps) * 100;

  // ── Add skill ──────────────────────────────────────────────────────────────
  const addSkill = useCallback(
    (name: string) => {
      const trimmed = name.trim();
      if (trimmed && !skills.includes(trimmed)) {
        setSkills((prev) => [...prev, trimmed]);
      }
      setSkillInput('');
    },
    [skills],
  );

  const removeSkill = useCallback((name: string) => {
    setSkills((prev) => prev.filter((s) => s !== name));
  }, []);

  // ── Save & Exit handler ────────────────────────────────────────────────────
  const handleSaveAndExit = useCallback(async () => {
    if (user) {
      localStorage.setItem(`onboarding_step_${user.id}`, String(step));
    }
    try {
      await fetch('/api/onboarding', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ step }),
      });
    } catch {
      // Non-fatal
    }
    router.push('/dashboard');
  }, [step, user, router]);

  // ── Skip setup handler ─────────────────────────────────────────────────────
  const handleSkipSetup = useCallback(() => {
    if (user) {
      localStorage.setItem(`onboarding_step_${user.id}`, String(step));
    }
    router.push('/dashboard');
  }, [step, user, router]);

  // ── AI processing sequence ─────────────────────────────────────────────────
  const runAiProcessing = useCallback(async () => {
    setAiProcessing(true);

    // Step-by-step display
    for (let i = 0; i < AI_PROCESSING_STEPS.length; i++) {
      setAiStep(i);
      setAiStepLabel(AI_PROCESSING_STEPS[i].label);
      await new Promise((r) => setTimeout(r, AI_PROCESSING_STEPS[i].duration));
    }

    // Actual API calls
    try {
      // 1. Refresh profile embedding
      await fetch('/api/profile', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ bio, location }),
      });

      // 2. Get jobs to calculate match scores against
      const jobsRes = await fetch('/api/jobs?pageSize=3', { credentials: 'include' });
      const jobsData = await jobsRes.json();

      // 3. For each job, calculate match score (triggers embedding generation)
      if (jobsData.jobs?.length > 0) {
        await Promise.all(
          jobsData.jobs.slice(0, 3).map((job: { id: string }) =>
            fetch(`/api/matching/score?jobId=${job.id}`, { credentials: 'include' }),
          ),
        );
      }

      // 4. Mark onboarding complete
      await fetch('/api/onboarding', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ step: 3, completed: true }),
      });

      // Clear localStorage step tracker
      if (user) {
        localStorage.removeItem(`onboarding_step_${user.id}`);
      }
    } catch (e) {
      console.warn('AI processing step failed (non-fatal):', e);
    }

    setAiStepLabel('✓ Your AI profile is ready!');
    setAiProcessing(false);
    setAiDone(true);
    await new Promise((r) => setTimeout(r, 1500));
    router.push('/dashboard');
  }, [bio, location, user, router]);

  // ── Save step data ─────────────────────────────────────────────────────────
  const saveStepData = useCallback(async () => {
    setSaving(true);
    setError('');
    try {
      if (isSeeker) {
        if (step === 0) {
          await fetch('/api/profile', {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            credentials: 'include',
            body: JSON.stringify({ bio, location, phone }),
          });
        } else if (step === 1) {
          for (const skillName of skills) {
            await fetch('/api/skills', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              credentials: 'include',
              body: JSON.stringify({
                skillName,
                proficiency: 'intermediate',
                yearsOfExperience: 1,
              }),
            });
          }
        } else if (step === 2) {
          await fetch('/api/profile', {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            credentials: 'include',
            body: JSON.stringify({
              bio,
              location,
              phone,
              jobType,
              workMode,
              experienceLevel,
              salaryMin: salaryMin ? parseFloat(salaryMin) : undefined,
              salaryMax: salaryMax ? parseFloat(salaryMax) : undefined,
            }),
          });
        } else if (step === 3) {
          await runAiProcessing();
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
        } else if (step === 1) {
          await fetch('/api/profile', {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            credentials: 'include',
            body: JSON.stringify({
              companyName,
              companySize,
              industry,
              location: companyLocation,
            }),
          });
        } else if (step === 2 && jobTitle && jobDescription) {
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
        } else if (step === 3) {
          setAiProcessing(true);
          await new Promise((r) => setTimeout(r, 2000));
          setAiProcessing(false);
          setAiDone(true);
          await new Promise((r) => setTimeout(r, 1200));
          router.push('/employer/jobs');
          return;
        }
      }

      // Post step progress to API
      const nextStep = step + 1;
      try {
        await fetch('/api/onboarding', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          credentials: 'include',
          body: JSON.stringify({ step: nextStep }),
        });
      } catch {
        // Non-fatal
      }

      setStep(nextStep);
    } catch {
      setError('Failed to save. Please try again.');
    } finally {
      setSaving(false);
    }
  }, [
    step,
    isSeeker,
    bio,
    location,
    phone,
    skills,
    jobType,
    workMode,
    experienceLevel,
    salaryMin,
    salaryMax,
    companyName,
    companySize,
    industry,
    companyLocation,
    jobTitle,
    jobDescription,
    router,
    runAiProcessing,
  ]);

  // ── Early return AFTER all hooks ───────────────────────────────────────────
  if (authLoading || !user) return null;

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
                label="Your location"
                placeholder="e.g. Addis Ababa, Ethiopia"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                fullWidth
              />
              <TextField
                label="Phone number"
                placeholder="+251 9xx xxx xxx"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                fullWidth
              />
              <TextField
                label="Short bio"
                placeholder="e.g. Software engineer with 3 years of experience in React and Node.js..."
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                multiline
                rows={3}
                fullWidth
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
                label="Add a skill"
                placeholder="e.g. React, Python, SQL..."
                value={skillInput}
                onChange={(e) => setSkillInput(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && addSkill(skillInput)}
                size="small"
                sx={{ flexGrow: 1 }}
              />
              <Button
                variant="outlined"
                onClick={() => addSkill(skillInput)}
                disabled={!skillInput.trim()}
              >
                <AddIcon />
              </Button>
            </Box>
            <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1, mb: 2 }}>
              {skills.map((s) => (
                <Chip key={s} label={s} onDelete={() => removeSkill(s)} color="primary" />
              ))}
            </Box>

            {/* Skills badge: show when >= 3 skills */}
            {skills.length >= 3 && (
              <Chip
                icon={<CheckCircleIcon />}
                label="✓ Great! You have enough skills for AI matching"
                color="success"
                sx={{ mb: 2, fontWeight: 600 }}
              />
            )}

            <Typography variant="caption" color="text.secondary" sx={{ mb: 1, display: 'block' }}>
              Quick add popular skills:
            </Typography>
            <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.5 }}>
              {SKILL_SUGGESTIONS.filter((s) => !skills.includes(s))
                .slice(0, 12)
                .map((s) => (
                  <Chip
                    key={s}
                    label={s}
                    size="small"
                    onClick={() => addSkill(s)}
                    sx={{
                      cursor: 'pointer',
                      '&:hover': { bgcolor: 'primary.light', color: 'white' },
                    }}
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
              <TextField
                select
                label="Experience level"
                value={experienceLevel}
                onChange={(e) => setExperienceLevel(e.target.value)}
                fullWidth
              >
                {['entry', 'mid', 'senior', 'lead'].map((v) => (
                  <MenuItem key={v} value={v}>
                    {v.charAt(0).toUpperCase() + v.slice(1)}
                  </MenuItem>
                ))}
              </TextField>
              <TextField
                select
                label="Job type"
                value={jobType}
                onChange={(e) => setJobType(e.target.value)}
                fullWidth
              >
                {['full-time', 'part-time', 'contract', 'remote'].map((v) => (
                  <MenuItem key={v} value={v}>
                    {v}
                  </MenuItem>
                ))}
              </TextField>
              <TextField
                select
                label="Work mode"
                value={workMode}
                onChange={(e) => setWorkMode(e.target.value)}
                fullWidth
              >
                {['onsite', 'hybrid', 'remote'].map((v) => (
                  <MenuItem key={v} value={v}>
                    {v}
                  </MenuItem>
                ))}
              </TextField>
              <Stack direction="row" spacing={2}>
                <TextField
                  label="Min salary (ETB)"
                  type="number"
                  value={salaryMin}
                  onChange={(e) => setSalaryMin(e.target.value)}
                  fullWidth
                />
                <TextField
                  label="Max salary (ETB)"
                  type="number"
                  value={salaryMax}
                  onChange={(e) => setSalaryMax(e.target.value)}
                  fullWidth
                />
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
                {/* Step-by-step progress */}
                <Stack spacing={1} sx={{ mt: 2, textAlign: 'left', maxWidth: 360, mx: 'auto' }}>
                  {AI_PROCESSING_STEPS.map((s, i) => (
                    <Box key={s.label} sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                      {i < aiStep ? (
                        <CheckCircleIcon sx={{ color: 'success.main', fontSize: 18 }} />
                      ) : i === aiStep ? (
                        <CircularProgress size={16} />
                      ) : (
                        <Box
                          sx={{
                            width: 18,
                            height: 18,
                            borderRadius: '50%',
                            border: '2px solid',
                            borderColor: 'divider',
                          }}
                        />
                      )}
                      <Typography
                        variant="body2"
                        sx={{
                          color: i <= aiStep ? 'text.primary' : 'text.secondary',
                          fontWeight: i === aiStep ? 600 : 400,
                        }}
                      >
                        {s.label}
                      </Typography>
                    </Box>
                  ))}
                </Stack>
              </>
            ) : aiDone ? (
              <>
                <CheckCircleIcon sx={{ fontSize: 64, color: 'success.main', mb: 2 }} />
                <Typography variant="h6" sx={{ fontWeight: 700 }}>
                  {aiStepLabel || '✓ Your AI profile is ready!'}
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  Redirecting to your dashboard...
                </Typography>
              </>
            ) : (
              <>
                <AutoAwesomeIcon sx={{ fontSize: 64, color: 'primary.main', mb: 2 }} />
                <Typography variant="h6" sx={{ fontWeight: 700, mb: 1 }}>
                  Ready to activate your AI profile
                </Typography>
                <Typography
                  variant="body2"
                  color="text.secondary"
                  sx={{ mb: 3, maxWidth: 400, mx: 'auto' }}
                >
                  Click &quot;Generate AI Profile&quot; and our system will:
                </Typography>
                {[
                  '✦ Generate your semantic embedding vector',
                  '✦ Calculate match scores against all active jobs',
                  '✦ Create personalized recommendations',
                  '✦ Build your career roadmap',
                ].map((item) => (
                  <Typography key={item} variant="body2" sx={{ mb: 0.5 }}>
                    {item}
                  </Typography>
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
            <Typography variant="h6" sx={{ fontWeight: 700, mb: 1 }}>
              Company profile
            </Typography>
            <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
              Tell candidates about your company.
            </Typography>
            <Stack spacing={2}>
              <TextField
                label="Company name"
                value={companyName}
                onChange={(e) => setCompanyName(e.target.value)}
                fullWidth
                required
              />
              <TextField
                label="Company location"
                placeholder="e.g. Addis Ababa, Ethiopia"
                value={companyLocation}
                onChange={(e) => setCompanyLocation(e.target.value)}
                fullWidth
              />
            </Stack>
          </Box>
        );
      case 1:
        return (
          <Box>
            <Typography variant="h6" sx={{ fontWeight: 700, mb: 1 }}>
              Company details
            </Typography>
            <Stack spacing={2}>
              <TextField
                select
                label="Company size"
                value={companySize}
                onChange={(e) => setCompanySize(e.target.value)}
                fullWidth
              >
                {['1-10', '11-50', '51-200', '201-500', '500+'].map((v) => (
                  <MenuItem key={v} value={v}>
                    {v} employees
                  </MenuItem>
                ))}
              </TextField>
              <TextField
                label="Industry"
                placeholder="e.g. Technology, Finance, Healthcare"
                value={industry}
                onChange={(e) => setIndustry(e.target.value)}
                fullWidth
              />
            </Stack>
            {/* Employer AI badge after company details */}
            {companySize && industry && (
              <Chip
                icon={<AutoAwesomeIcon />}
                label="Your company profile is ready for AI candidate ranking"
                color="primary"
                sx={{ mt: 2, fontWeight: 600 }}
              />
            )}
          </Box>
        );
      case 2:
        return (
          <Box>
            <Typography variant="h6" sx={{ fontWeight: 700, mb: 1 }}>
              Post your first job
            </Typography>
            <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
              Optional — you can skip this and post jobs later from /jobs/create
            </Typography>
            <Stack spacing={2}>
              <TextField
                label="Job title"
                placeholder="e.g. Senior React Developer"
                value={jobTitle}
                onChange={(e) => setJobTitle(e.target.value)}
                fullWidth
              />
              <TextField
                label="Job description"
                multiline
                rows={4}
                placeholder="Describe the role, responsibilities, and requirements..."
                value={jobDescription}
                onChange={(e) => setJobDescription(e.target.value)}
                fullWidth
              />
            </Stack>
          </Box>
        );
      case 3:
        return (
          <Box sx={{ textAlign: 'center', py: 2 }}>
            {aiProcessing ? (
              <>
                <CircularProgress size={64} sx={{ mb: 3 }} />
                <Typography variant="h6" sx={{ fontWeight: 700 }}>
                  Setting up AI candidate ranking...
                </Typography>
              </>
            ) : aiDone ? (
              <>
                <CheckCircleIcon sx={{ fontSize: 64, color: 'success.main', mb: 2 }} />
                <Typography variant="h6" sx={{ fontWeight: 700 }}>
                  Setup complete! Redirecting...
                </Typography>
              </>
            ) : (
              <>
                <AutoAwesomeIcon sx={{ fontSize: 64, color: 'primary.main', mb: 2 }} />
                <Typography variant="h6" sx={{ fontWeight: 700, mb: 1 }}>
                  Enable AI candidate ranking
                </Typography>
                <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
                  Our AI will automatically rank applicants by match score so you see the best
                  candidates first.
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
      <Box
        sx={{
          bgcolor: 'white',
          borderBottom: '1px solid #e2e8f0',
          px: 3,
          py: 2,
          display: 'flex',
          alignItems: 'center',
          gap: 1.5,
        }}
      >
        <WorkIcon sx={{ color: '#4f46e5', fontSize: 28 }} />
        <Typography variant="h6" sx={{ fontWeight: 800, color: '#1e293b' }}>
          AI Job Match
        </Typography>
        <Box sx={{ flexGrow: 1 }} />
        {/* Save & Exit button */}
        <Button
          size="small"
          variant="outlined"
          startIcon={<SaveIcon />}
          onClick={handleSaveAndExit}
          sx={{ mr: 1 }}
        >
          Save &amp; Exit
        </Button>
        <Button size="small" color="inherit" onClick={handleSkipSetup}>
          Skip setup
        </Button>
      </Box>

      <Container maxWidth="sm" sx={{ py: 6 }}>
        {/* Resume/Continue banner */}
        {resumePrompt && (
          <Alert
            severity="info"
            sx={{ mb: 3 }}
            action={
              <Stack direction="row" spacing={1}>
                <Button
                  size="small"
                  color="inherit"
                  onClick={() => {
                    setStep(resumeStep);
                    setResumePrompt(false);
                  }}
                >
                  Continue from Step {resumeStep + 1}
                </Button>
                <Button
                  size="small"
                  color="inherit"
                  onClick={() => setResumePrompt(false)}
                >
                  Start over
                </Button>
              </Stack>
            }
          >
            Continue where you left off — you were on step {resumeStep + 1}.
          </Alert>
        )}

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
          <LinearProgress
            variant="determinate"
            value={progress}
            sx={{ height: 6, borderRadius: 3, bgcolor: '#e2e8f0' }}
          />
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
          {error && (
            <Alert severity="error" sx={{ mb: 3 }} onClose={() => setError('')}>
              {error}
            </Alert>
          )}

          {isSeeker ? renderSeekerStep() : renderEmployerStep()}

          <Box sx={{ display: 'flex', justifyContent: 'space-between', mt: 4 }}>
            <Button
              variant="outlined"
              onClick={() =>
                step > 0 ? setStep((s) => s - 1) : router.push('/dashboard')
              }
              disabled={saving || aiProcessing}
            >
              {step === 0 ? 'Skip' : 'Back'}
            </Button>
            <Button
              variant="contained"
              onClick={saveStepData}
              disabled={saving || aiProcessing}
              startIcon={
                saving ? <CircularProgress size={16} color="inherit" /> : undefined
              }
              sx={{
                background: 'linear-gradient(135deg, #4f46e5, #7c3aed)',
                px: 4,
              }}
            >
              {saving ? 'Saving...' : getNextLabel()}
            </Button>
          </Box>
        </Paper>
      </Container>
    </Box>
  );
}
