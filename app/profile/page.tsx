'use client';

import { useState, useEffect, useCallback } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { useRouter } from 'next/navigation';
import {
  Box, Typography, TextField, Button, Chip, Dialog, DialogTitle,
  DialogContent, DialogActions, Alert, Tabs, Tab, Grid, Switch,
  FormControlLabel, Divider, MenuItem, LinearProgress, CircularProgress,
  IconButton, InputAdornment, Paper,
} from '@mui/material';
import AddIcon from '@mui/icons-material/Add';
import DeleteIcon from '@mui/icons-material/Delete';
import SaveIcon from '@mui/icons-material/Save';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import PersonIcon from '@mui/icons-material/Person';
import EmailIcon from '@mui/icons-material/Email';
import PhoneIcon from '@mui/icons-material/Phone';
import LinkIcon from '@mui/icons-material/Link';
import GitHubIcon from '@mui/icons-material/GitHub';
import LinkedInIcon from '@mui/icons-material/LinkedIn';
import WorkIcon from '@mui/icons-material/Work';
import LocationOnIcon from '@mui/icons-material/LocationOn';
import { AppShell } from '@/components/layout/AppShell';
import ResumeUpload from '@/components/ResumeUpload';

interface Skill {
  id: string;
  skillId: string;
  name: string;
  proficiency: string;
  years_of_experience: number;
  yearsOfExperience?: number;
}

interface WorkExperience {
  id: string;
  company: string;
  position: string;
  location?: string;
  start_date: string;
  end_date: string | null;
  current: boolean;
  description: string;
  // camelCase aliases for backward compatibility
  startDate?: string;
  endDate?: string | null;
  isCurrent?: boolean;
  is_current?: boolean;
}

interface ProfileData {
  bio?: string;
  location?: string;
  phone?: string;
  website?: string;
  githubUrl?: string;
  linkedinUrl?: string;
  salaryMin?: number | null;
  salaryMax?: number | null;
  jobType?: string;
  workMode?: string;
  experienceLevel?: string;
  isAnonymous?: boolean;
  hasNoExperience?: boolean;
  resumeUrl?: string;
  profileComplete?: number;
  companyName?: string;
  companySize?: string;
  industry?: string;
  logo?: string;
  description?: string;
}

// ── Validation helpers ────────────────────────────────────────────────────
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_RE = /^[+]?[\d\s\-().]{7,20}$/;
const URL_RE   = /^https?:\/\/.+\..+/;
const today    = () => new Date().toISOString().split('T')[0];

function validateProfile(data: ProfileData): string | null {
  if (data.phone && !PHONE_RE.test(data.phone))
    return 'Phone number format is invalid (e.g. +251 91 123 4567)';
  if (data.website && !URL_RE.test(data.website))
    return 'Website must start with https:// or http://';
  if (data.githubUrl && !URL_RE.test(data.githubUrl))
    return 'GitHub URL must start with https://';
  if (data.linkedinUrl && !URL_RE.test(data.linkedinUrl))
    return 'LinkedIn URL must start with https://';
  if (data.salaryMin != null && data.salaryMax != null && data.salaryMin > data.salaryMax)
    return 'Minimum salary cannot exceed maximum salary';
  return null;
}

function validateExperience(exp: {
  company: string; position: string; startDate: string;
  endDate: string; current: boolean;
}): string | null {
  if (!exp.company.trim()) return 'Company name is required';
  if (!exp.position.trim()) return 'Position is required';
  if (!exp.startDate) return 'Start date is required';
  if (exp.startDate > today()) return 'Start date cannot be in the future';
  if (!exp.current) {
    if (!exp.endDate) return 'End date is required (or check "I currently work here")';
    if (exp.endDate > today()) return 'End date cannot be in the future';
    if (exp.endDate < exp.startDate) return 'End date cannot be before start date';
  }
  return null;
}

// ── Style constants ───────────────────────────────────────────────────────
const TEAL_GRADIENT = 'linear-gradient(135deg, #14B8A6, #0F766E)';

const cardSx = {
  p: { xs: 2, sm: 4 },
  bgcolor: '#ffffff',
  borderRadius: 3,
  border: '1px solid #E7E5E4',
  boxShadow: '0 1px 3px rgba(0,0,0,0.06)',
};

const sectionTitleSx = {
  fontWeight: 700,
  color: '#1C1917',
  mb: 0.5,
};

const proficiencyColor = (level: string) => {
  if (level === 'expert') return '#22c55e';
  if (level === 'intermediate') return '#f59e0b';
  return '#3b82f6';
};

export default function ProfilePage() {
  const { user, loading: authLoading } = useAuth();
  const router = useRouter();
  const [tab, setTab] = useState(0);

  const [formData, setFormData] = useState<ProfileData>({});
  const [originalData, setOriginalData] = useState<ProfileData>({});
  const [skills, setSkills] = useState<Skill[]>([]);
  const [experiences, setExperiences] = useState<WorkExperience[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const [skillDialogOpen, setSkillDialogOpen] = useState(false);
  const [expDialogOpen, setExpDialogOpen] = useState(false);
  const [newSkill, setNewSkill] = useState({ name: '', proficiency: 'beginner', years: 0 });
  const [newExp, setNewExp] = useState({
    company: '', position: '', location: '', startDate: '', endDate: '', current: false, description: '',
  });
  const [expErrors, setExpErrors] = useState<Record<string, string>>({});
  const [addingSkill, setAddingSkill] = useState(false);
  const [addingExp, setAddingExp] = useState(false);

  const loadProfile = useCallback(async () => {
    try {
      const res = await fetch('/api/profile');
      const data = await res.json();
      const profile: ProfileData = data.profile ?? {};
      setFormData(profile);
      setOriginalData(JSON.parse(JSON.stringify(profile)));
      setSkills(data.skills || []);
      setExperiences(data.workExperience || []);
    } catch {
      setError('Failed to load profile');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!authLoading && !user) router.push('/login');
    if (user) loadProfile();
  }, [user, authLoading, router, loadProfile]);

  const hasChanges = JSON.stringify(formData) !== JSON.stringify(originalData);

  const handleFieldChange = useCallback((field: string, value: unknown) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
  }, []);

  const handleSaveAll = useCallback(async () => {
    const validationError = validateProfile(formData);
    if (validationError) { setError(validationError); return; }

    setSaving(true);
    setError('');
    try {
      const res = await fetch('/api/profile', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData),
      });
      if (res.ok) {
        await loadProfile();
        setSuccess('Profile saved successfully!');
        setTimeout(() => setSuccess(''), 3000);
      } else {
        const d = await res.json();
        setError(d.error || 'Failed to save profile');
      }
    } catch {
      setError('Failed to save profile');
    } finally {
      setSaving(false);
    }
  }, [formData, loadProfile]);

  const addSkill = useCallback(async () => {
    if (!newSkill.name.trim()) { setError('Skill name is required'); return; }
    if (newSkill.years < 0 || newSkill.years > 50) { setError('Years of experience must be 0–50'); return; }

    setAddingSkill(true);
    try {
      const res = await fetch('/api/skills', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          skillName: newSkill.name,
          proficiency: newSkill.proficiency,
          yearsOfExperience: newSkill.years,
        }),
      });
      if (res.ok) {
        setSkillDialogOpen(false);
        setNewSkill({ name: '', proficiency: 'beginner', years: 0 });
        await loadProfile();
        setSuccess('Skill added!');
        setTimeout(() => setSuccess(''), 3000);
      } else {
        const d = await res.json();
        setError(d.error || 'Failed to add skill');
      }
    } catch {
      setError('Failed to add skill');
    } finally {
      setAddingSkill(false);
    }
  }, [newSkill, loadProfile]);

  const removeSkill = useCallback(async (skillId: string) => {
    try {
      const res = await fetch(`/api/skills?skillId=${skillId}`, {
        method: 'DELETE',
        credentials: 'include',
      });
      if (res.ok) {
        // Optimistically remove from list immediately, then reload
        setSkills((prev) => prev.filter((s) => s.skillId !== skillId));
        setSuccess('Skill removed');
        setTimeout(() => setSuccess(''), 3000);
        loadProfile();
      } else {
        setError('Failed to remove skill');
      }
    } catch { setError('Failed to remove skill'); }
  }, [loadProfile]);

  const addExperience = useCallback(async () => {
    const valErr = validateExperience(newExp);
    if (valErr) { setError(valErr); return; }

    setAddingExp(true);
    try {
      const res = await fetch('/api/experience', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          company: newExp.company,
          position: newExp.position,
          location: newExp.location,
          startDate: newExp.startDate,
          endDate: newExp.current ? null : newExp.endDate,
          current: newExp.current,
          description: newExp.description,
        }),
      });
      if (res.ok) {
        setExpDialogOpen(false);
        setNewExp({ company: '', position: '', location: '', startDate: '', endDate: '', current: false, description: '' });
        await loadProfile();
        setSuccess('Experience added!');
        setTimeout(() => setSuccess(''), 3000);
      } else {
        const d = await res.json();
        setError(d.error || 'Failed to add experience');
      }
    } catch { setError('Failed to add experience'); }
    finally { setAddingExp(false); }
  }, [newExp, loadProfile]);

  const removeExperience = useCallback(async (expId: string) => {
    try {
      const res = await fetch(`/api/experience?experienceId=${expId}`, { method: 'DELETE' });
      if (res.ok) { await loadProfile(); setSuccess('Experience removed'); setTimeout(() => setSuccess(''), 3000); }
      else setError('Failed to remove experience');
    } catch { setError('Failed to remove experience'); }
  }, [loadProfile]);

  if (loading || authLoading) {
    return (
      <AppShell maxWidth="xl">
        <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '60vh' }}>
          <CircularProgress sx={{ color: '#14B8A6' }} />
        </Box>
      </AppShell>
    );
  }

  const isCandidate = user?.role === 'candidate' || user?.role === 'job_seeker';
  const initials = (user?.name || 'U').split(' ').map((n: string) => n[0]).join('').toUpperCase().slice(0, 2);

  return (
    <AppShell maxWidth="xl">
      {/* ── Page header ── */}
      <Box sx={{ mb: 3, display: 'flex', alignItems: 'center', gap: 1.5 }}>
        <IconButton
          onClick={() => router.back()}
          size="small"
          sx={{ border: '1px solid #E7E5E4', bgcolor: '#fff', '&:hover': { bgcolor: '#f1f5f9' } }}
        >
          <ArrowBackIcon fontSize="small" sx={{ color: '#44403C' }} />
        </IconButton>
        <Box>
          <Typography variant="h5" sx={{ fontWeight: 700, color: '#1C1917' }}>My Profile</Typography>
          <Typography variant="body2" sx={{ color: '#44403C' }}>Manage your information and preferences</Typography>
        </Box>
      </Box>

      {error && (
        <Alert severity="error" sx={{ mb: 2, borderRadius: 2 }} onClose={() => setError('')}>{error}</Alert>
      )}
      {success && (
        <Alert severity="success" sx={{ mb: 2, borderRadius: 2 }} onClose={() => setSuccess('')}>{success}</Alert>
      )}

      {/* ── Two-column layout ── */}
      <Box sx={{ display: 'flex', gap: 3, alignItems: 'flex-start', flexDirection: { xs: 'column', md: 'row' } }}>

        {/* ── LEFT SIDEBAR ── */}
        <Box sx={{ width: { xs: '100%', md: 280 }, flexShrink: 0 }}>
          <Box sx={{ ...cardSx, p: 3, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 1.5 }}>
            {/* Avatar */}
            <Box sx={{
              width: 64, height: 64, borderRadius: '50%',
              background: TEAL_GRADIENT,
              display: 'flex', alignItems: 'center', justifyContent: 'center',
            }}>
              <Typography sx={{ color: '#fff', fontWeight: 700, fontSize: 22 }}>{initials}</Typography>
            </Box>

            {/* Name & role */}
            <Box sx={{ textAlign: 'center' }}>
              <Typography variant="h6" sx={{ fontWeight: 700, color: '#1C1917', lineHeight: 1.3 }}>
                {user?.name || 'User'}
              </Typography>
              <Chip
                label={isCandidate ? 'Job Seeker' : 'Employer'}
                size="small"
                sx={{ mt: 0.5, bgcolor: '#f0fdfa', color: '#0F766E', fontWeight: 600, fontSize: 11 }}
              />
            </Box>

            {/* Profile completeness */}
            {formData.profileComplete != null && (
              <Box sx={{ width: '100%' }}>
                <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 0.5 }}>
                  <Typography variant="caption" sx={{ color: '#44403C', fontWeight: 600 }}>Profile Complete</Typography>
                  <Typography variant="caption" sx={{ color: '#14B8A6', fontWeight: 700 }}>{formData.profileComplete}%</Typography>
                </Box>
                <LinearProgress
                  variant="determinate"
                  value={formData.profileComplete}
                  sx={{
                    height: 6, borderRadius: 3,
                    bgcolor: '#E7E5E4',
                    '& .MuiLinearProgress-bar': { background: TEAL_GRADIENT, borderRadius: 3 },
                  }}
                />
              </Box>
            )}

            <Divider sx={{ width: '100%', my: 0.5 }} />

            {/* Quick stats */}
            <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap', justifyContent: 'center' }}>
              <Chip
                label={`${skills.length} skill${skills.length !== 1 ? 's' : ''}`}
                size="small"
                sx={{ bgcolor: '#f1f5f9', color: '#44403C', fontSize: 11 }}
              />
              <Chip
                label={`${experiences.length} exp${experiences.length !== 1 ? 's' : ''}`}
                size="small"
                sx={{ bgcolor: '#f1f5f9', color: '#44403C', fontSize: 11 }}
              />
            </Box>
          </Box>
        </Box>

        {/* ── RIGHT MAIN CONTENT ── */}
        <Box sx={{ flex: 1, minWidth: 0 }}>

          {/* Tab bar */}
          <Tabs
            value={tab}
            onChange={(_, v) => setTab(v)}
            sx={{
              borderBottom: 1, borderColor: 'divider', mb: 3,
              '& .MuiTab-root': { fontWeight: 600, color: '#44403C', textTransform: 'none', fontSize: 14 },
              '& .Mui-selected': { color: '#14B8A6 !important' },
              '& .MuiTabs-indicator': { bgcolor: '#14B8A6', height: 3, borderRadius: '3px 3px 0 0' },
            }}
          >
            <Tab label="Basic Info" />
            <Tab label="Skills" />
            <Tab label="Work Experience" />
          </Tabs>

          {/* ══ TAB 0 — Basic Info ══ */}
          {tab === 0 && (
            <Box sx={{ ...cardSx }}>
              {isCandidate ? (
                <Grid container spacing={3}>
                  {/* Anonymous toggle */}
                  <Grid size={{ xs: 12 }}>
                    <FormControlLabel
                      control={
                        <Switch
                          checked={!!formData.isAnonymous}
                          onChange={(e) => handleFieldChange('isAnonymous', e.target.checked)}
                          sx={{ '& .Mui-checked': { color: '#14B8A6' }, '& .Mui-checked + .MuiSwitch-track': { bgcolor: '#14B8A6' } }}
                        />
                      }
                      label={
                        <Box>
                          <Typography variant="body2" sx={{ fontWeight: 600, color: '#1C1917' }}>Anonymous Profile Mode</Typography>
                          <Typography variant="caption" sx={{ color: '#44403C' }}>Hides your identity until you apply</Typography>
                        </Box>
                      }
                    />
                  </Grid>

                  {/* Personal section */}
                  <Grid size={{ xs: 12 }}>
                    <Typography variant="h6" sx={{ ...sectionTitleSx, fontSize: 14, textTransform: 'uppercase', letterSpacing: 0.5, color: '#A8A29E' }}>
                      Personal
                    </Typography>
                    <Divider sx={{ mb: 2 }} />
                  </Grid>

                  <Grid size={{ xs: 12, sm: 6 }}>
                    <TextField
                      fullWidth label="Full Name" value={user?.name || ''} disabled
                      slotProps={{ input: { startAdornment: <InputAdornment position="start"><PersonIcon sx={{ color: '#A8A29E', fontSize: 20 }} /></InputAdornment> } }}
                    />
                  </Grid>
                  <Grid size={{ xs: 12, sm: 6 }}>
                    <TextField
                      fullWidth label="Email" value={user?.email || ''} disabled
                      slotProps={{ input: { startAdornment: <InputAdornment position="start"><EmailIcon sx={{ color: '#A8A29E', fontSize: 20 }} /></InputAdornment> } }}
                    />
                  </Grid>
                  <Grid size={{ xs: 12 }}>
                    <TextField
                      fullWidth label="Bio" multiline rows={3} value={formData.bio || ''}
                      onChange={(e) => handleFieldChange('bio', e.target.value)}
                      placeholder="Tell employers about yourself…"
                    />
                  </Grid>
                  <Grid size={{ xs: 12, sm: 6 }}>
                    <TextField
                      fullWidth label="Location" value={formData.location || ''}
                      onChange={(e) => handleFieldChange('location', e.target.value)}
                      placeholder="e.g., Addis Ababa, Ethiopia"
                      slotProps={{ input: { startAdornment: <InputAdornment position="start"><LocationOnIcon sx={{ color: '#A8A29E', fontSize: 20 }} /></InputAdornment> } }}
                    />
                  </Grid>
                  <Grid size={{ xs: 12, sm: 6 }}>
                    <TextField
                      fullWidth label="Phone" value={formData.phone || ''}
                      onChange={(e) => handleFieldChange('phone', e.target.value)}
                      placeholder="+251 91 123 4567"
                      error={!!formData.phone && !PHONE_RE.test(formData.phone)}
                      helperText={formData.phone && !PHONE_RE.test(formData.phone) ? 'Invalid phone number' : ''}
                      slotProps={{ input: { startAdornment: <InputAdornment position="start"><PhoneIcon sx={{ color: '#A8A29E', fontSize: 20 }} /></InputAdornment> } }}
                    />
                  </Grid>

                  {/* Resume */}
                  <Grid size={{ xs: 12 }}>
                    <ResumeUpload
                      currentResumeUrl={formData.resumeUrl || null}
                      onUploadComplete={(url) => handleFieldChange('resumeUrl', url)}
                      onDelete={() => handleFieldChange('resumeUrl', '')}
                    />
                  </Grid>

                  {/* Contact Links section */}
                  <Grid size={{ xs: 12 }}>
                    <Typography variant="h6" sx={{ ...sectionTitleSx, fontSize: 14, textTransform: 'uppercase', letterSpacing: 0.5, color: '#A8A29E', mt: 1 }}>
                      Contact Links
                    </Typography>
                    <Divider sx={{ mb: 2 }} />
                  </Grid>

                  <Grid size={{ xs: 12, sm: 6 }}>
                    <TextField
                      fullWidth label="Website / Portfolio" value={formData.website || ''}
                      onChange={(e) => handleFieldChange('website', e.target.value)}
                      placeholder="https://yourportfolio.com"
                      error={!!formData.website && !URL_RE.test(formData.website)}
                      helperText={formData.website && !URL_RE.test(formData.website) ? 'Must start with https://' : ''}
                      slotProps={{ input: { startAdornment: <InputAdornment position="start"><LinkIcon sx={{ color: '#A8A29E', fontSize: 20 }} /></InputAdornment> } }}
                    />
                  </Grid>
                  <Grid size={{ xs: 12, sm: 6 }}>
                    <TextField
                      fullWidth label="GitHub URL" value={formData.githubUrl || ''}
                      onChange={(e) => handleFieldChange('githubUrl', e.target.value)}
                      placeholder="https://github.com/yourusername"
                      error={!!formData.githubUrl && !URL_RE.test(formData.githubUrl)}
                      helperText={formData.githubUrl && !URL_RE.test(formData.githubUrl) ? 'Must start with https://' : ''}
                      slotProps={{ input: { startAdornment: <InputAdornment position="start"><GitHubIcon sx={{ color: '#A8A29E', fontSize: 20 }} /></InputAdornment> } }}
                    />
                  </Grid>
                  <Grid size={{ xs: 12 }}>
                    <TextField
                      fullWidth label="LinkedIn URL" value={formData.linkedinUrl || ''}
                      onChange={(e) => handleFieldChange('linkedinUrl', e.target.value)}
                      placeholder="https://linkedin.com/in/yourusername"
                      error={!!formData.linkedinUrl && !URL_RE.test(formData.linkedinUrl)}
                      helperText={formData.linkedinUrl && !URL_RE.test(formData.linkedinUrl) ? 'Must start with https://' : ''}
                      slotProps={{ input: { startAdornment: <InputAdornment position="start"><LinkedInIcon sx={{ color: '#A8A29E', fontSize: 20 }} /></InputAdornment> } }}
                    />
                  </Grid>

                  {/* Job Preferences section */}
                  <Grid size={{ xs: 12 }}>
                    <Typography variant="h6" sx={{ ...sectionTitleSx, fontSize: 14, textTransform: 'uppercase', letterSpacing: 0.5, color: '#A8A29E', mt: 1 }}>
                      Job Preferences
                    </Typography>
                    <Divider sx={{ mb: 2 }} />
                  </Grid>

                  <Grid size={{ xs: 6, sm: 3 }}>
                    <TextField
                      fullWidth type="number" label="Min Salary (ETB)" value={formData.salaryMin ?? ''}
                      onChange={(e) => {
                        const v = e.target.value ? Math.max(0, parseFloat(e.target.value)) : null;
                        handleFieldChange('salaryMin', v);
                      }}
                      slotProps={{ htmlInput: { min: 0, step: 1000 } }}
                      error={!!(formData.salaryMin != null && formData.salaryMin < 0)}
                      helperText={formData.salaryMin != null && formData.salaryMin < 0 ? 'Must be ≥ 0' : ''}
                    />
                  </Grid>
                  <Grid size={{ xs: 6, sm: 3 }}>
                    <TextField
                      fullWidth type="number" label="Max Salary (ETB)" value={formData.salaryMax ?? ''}
                      onChange={(e) => {
                        const v = e.target.value ? Math.max(0, parseFloat(e.target.value)) : null;
                        handleFieldChange('salaryMax', v);
                      }}
                      slotProps={{ htmlInput: { min: 0, step: 1000 } }}
                      error={!!(formData.salaryMin && formData.salaryMax && formData.salaryMin > formData.salaryMax)}
                      helperText={formData.salaryMin && formData.salaryMax && formData.salaryMin > formData.salaryMax ? 'Max must be ≥ min salary' : ''}
                    />
                  </Grid>
                  <Grid size={{ xs: 12, sm: 3 }}>
                    <TextField fullWidth select label="Job Type" value={formData.jobType || ''} onChange={(e) => handleFieldChange('jobType', e.target.value)}>
                      <MenuItem value="">Not specified</MenuItem>
                      <MenuItem value="full-time">Full-time</MenuItem>
                      <MenuItem value="part-time">Part-time</MenuItem>
                      <MenuItem value="contract">Contract</MenuItem>
                      <MenuItem value="internship">Internship</MenuItem>
                    </TextField>
                  </Grid>
                  <Grid size={{ xs: 12, sm: 3 }}>
                    <TextField fullWidth select label="Work Mode" value={formData.workMode || ''} onChange={(e) => handleFieldChange('workMode', e.target.value)}>
                      <MenuItem value="">Not specified</MenuItem>
                      <MenuItem value="onsite">On-site</MenuItem>
                      <MenuItem value="hybrid">Hybrid</MenuItem>
                      <MenuItem value="remote">Remote</MenuItem>
                    </TextField>
                  </Grid>
                  <Grid size={{ xs: 12 }}>
                    <TextField fullWidth select label="Experience Level" value={formData.experienceLevel || ''} onChange={(e) => handleFieldChange('experienceLevel', e.target.value)}>
                      <MenuItem value="">Not specified</MenuItem>
                      <MenuItem value="entry">Entry Level (0–2 years)</MenuItem>
                      <MenuItem value="mid">Mid Level (3–5 years)</MenuItem>
                      <MenuItem value="senior">Senior Level (6–9 years)</MenuItem>
                      <MenuItem value="lead">Lead / Executive (10+ years)</MenuItem>
                    </TextField>
                  </Grid>
                </Grid>

              ) : (
                /* Employer basic info */
                <Grid container spacing={3}>
                  <Grid size={{ xs: 12 }}>
                    <Typography variant="h6" sx={{ ...sectionTitleSx, fontSize: 14, textTransform: 'uppercase', letterSpacing: 0.5, color: '#A8A29E' }}>
                      Company Details
                    </Typography>
                    <Divider sx={{ mb: 2 }} />
                  </Grid>
                  {/* Warn if company name looks like it was auto-set from the user's name */}
                  {formData.companyName && formData.companyName === user?.name && (
                    <Grid size={{ xs: 12 }}>
                      <Alert severity="warning" sx={{ mb: 1 }}>
                        Your company name is set to your personal name (<strong>{formData.companyName}</strong>). Please update it to your actual company name and click Save.
                      </Alert>
                    </Grid>
                  )}
                  <Grid size={{ xs: 12 }}>
                    <TextField
                      fullWidth label="Company Name *" value={formData.companyName || ''}
                      onChange={(e) => handleFieldChange('companyName', e.target.value)}
                      placeholder="e.g., Acme Corp, TechEthiopia Ltd."
                      helperText="This name appears on all your job postings."
                      slotProps={{ input: { startAdornment: <InputAdornment position="start"><WorkIcon sx={{ color: '#A8A29E', fontSize: 20 }} /></InputAdornment> } }}
                    />
                  </Grid>
                  <Grid size={{ xs: 12, sm: 6 }}>
                    <TextField fullWidth label="Company Size" value={formData.companySize || ''} onChange={(e) => handleFieldChange('companySize', e.target.value)} placeholder="e.g., 1-10, 51-200" />
                  </Grid>
                  <Grid size={{ xs: 12, sm: 6 }}>
                    <TextField fullWidth label="Industry" value={formData.industry || ''} onChange={(e) => handleFieldChange('industry', e.target.value)} />
                  </Grid>
                  <Grid size={{ xs: 12 }}>
                    <TextField
                      fullWidth label="Website URL" value={formData.website || ''}
                      onChange={(e) => handleFieldChange('website', e.target.value)}
                      placeholder="https://yourcompany.com"
                      error={!!formData.website && !URL_RE.test(formData.website)}
                      helperText={formData.website && !URL_RE.test(formData.website) ? 'Must start with https://' : ''}
                      slotProps={{ input: { startAdornment: <InputAdornment position="start"><LinkIcon sx={{ color: '#A8A29E', fontSize: 20 }} /></InputAdornment> } }}
                    />
                  </Grid>
                  <Grid size={{ xs: 12 }}>
                    <TextField
                      fullWidth label="Location" value={formData.location || ''}
                      onChange={(e) => handleFieldChange('location', e.target.value)}
                      slotProps={{ input: { startAdornment: <InputAdornment position="start"><LocationOnIcon sx={{ color: '#A8A29E', fontSize: 20 }} /></InputAdornment> } }}
                    />
                  </Grid>
                  <Grid size={{ xs: 12 }}>
                    <TextField fullWidth multiline rows={4} label="Company Description" value={formData.description || ''} onChange={(e) => handleFieldChange('description', e.target.value)} />
                  </Grid>
                </Grid>
              )}
            </Box>
          )}

          {/* ══ TAB 1 — Skills ══ */}
          {tab === 1 && (
            <Box sx={{ ...cardSx }}>
              <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
                <Typography variant="h5" sx={{ fontWeight: 700, color: '#1C1917' }}>My Skills</Typography>
                <Button
                  variant="contained"
                  startIcon={<AddIcon />}
                  onClick={() => setSkillDialogOpen(true)}
                  sx={{ background: TEAL_GRADIENT, borderRadius: 2, textTransform: 'none', fontWeight: 600, boxShadow: 'none', '&:hover': { boxShadow: '0 4px 12px rgba(20,184,166,0.35)' } }}
                >
                  Add Skill
                </Button>
              </Box>

              {skills.length === 0 ? (
                <Box sx={{
                  border: '2px dashed #E7E5E4', borderRadius: 3, py: 6,
                  display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 1.5,
                }}>
                  <Box sx={{
                    width: 48, height: 48, borderRadius: '50%',
                    bgcolor: '#f1f5f9', display: 'flex', alignItems: 'center', justifyContent: 'center',
                  }}>
                    <AddIcon sx={{ color: '#A8A29E', fontSize: 24 }} />
                  </Box>
                  <Typography variant="body1" sx={{ fontWeight: 600, color: '#44403C' }}>Add your first skill</Typography>
                  <Typography variant="body2" sx={{ color: '#A8A29E' }}>Showcase your expertise to employers</Typography>
                  <Button
                    variant="outlined"
                    size="small"
                    onClick={() => setSkillDialogOpen(true)}
                    sx={{ mt: 0.5, borderColor: '#14B8A6', color: '#14B8A6', textTransform: 'none', borderRadius: 2 }}
                  >
                    Add Skill
                  </Button>
                </Box>
              ) : (
                <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.5 }}>
                  {skills.map((skill) => (
                    <Box
                      key={skill.id}
                      sx={{
                        display: 'flex', alignItems: 'center', gap: 2,
                        p: 2, borderRadius: 2, border: '1px solid #E7E5E4',
                        bgcolor: '#FAFAF9', transition: 'box-shadow 0.15s',
                        '&:hover': { boxShadow: '0 2px 8px rgba(0,0,0,0.08)', '& .skill-delete': { opacity: 1 } },
                      }}
                    >
                      {/* Proficiency dot */}
                      <Box sx={{
                        width: 10, height: 10, borderRadius: '50%',
                        bgcolor: proficiencyColor(skill.proficiency),
                        flexShrink: 0,
                      }} />

                      {/* Skill name */}
                      <Typography variant="body1" sx={{ fontWeight: 700, color: '#1C1917', flex: 1 }}>
                        {skill.name}
                      </Typography>

                      {/* Proficiency badge */}
                      <Chip
                        label={skill.proficiency || 'beginner'}
                        size="small"
                        sx={{
                          bgcolor: '#f1f5f9', color: '#44403C',
                          fontSize: 11, fontWeight: 600, textTransform: 'capitalize',
                        }}
                      />

                      {/* Years tag */}
                      {(skill.yearsOfExperience ?? skill.years_of_experience) > 0 && (
                        <Chip
                          label={`${skill.yearsOfExperience ?? skill.years_of_experience}yr${(skill.yearsOfExperience ?? skill.years_of_experience) !== 1 ? 's' : ''}`}
                          size="small"
                          sx={{ bgcolor: '#f0fdfa', color: '#0F766E', fontSize: 11, fontWeight: 600 }}
                        />
                      )}

                      {/* Delete on hover */}
                      <IconButton
                        size="small"
                        className="skill-delete"
                        onClick={() => removeSkill(skill.skillId)}
                        sx={{ opacity: 0, transition: 'opacity 0.15s', color: '#ef4444', '&:hover': { bgcolor: '#fee2e2' } }}
                      >
                        <DeleteIcon fontSize="small" />
                      </IconButton>
                    </Box>
                  ))}
                </Box>
              )}
            </Box>
          )}

          {/* ══ TAB 2 — Work Experience ══ */}
          {tab === 2 && (
            <Box sx={{ display: 'flex', flexDirection: 'column', gap: 3 }}>

              {/* ── No Experience toggle card ── */}
              <Box sx={{ ...cardSx, p: { xs: 2, sm: 3 } }}>
                <FormControlLabel
                  control={
                    <Switch
                      checked={!!formData.hasNoExperience}
                      onChange={async (e) => {
                        const val = e.target.checked;
                        handleFieldChange('hasNoExperience', val);
                        // Auto-save immediately so onboarding step logic picks it up
                        try {
                          await fetch('/api/profile', {
                            method: 'PUT',
                            headers: { 'Content-Type': 'application/json' },
                            body: JSON.stringify({ ...formData, hasNoExperience: val }),
                          });
                          setSuccess(val ? 'Marked as no experience — entry-level jobs will be prioritised.' : 'Experience status updated.');
                          setTimeout(() => setSuccess(''), 4000);
                        } catch { /* non-fatal */ }
                      }}
                      sx={{ '& .Mui-checked': { color: '#14B8A6' }, '& .Mui-checked + .MuiSwitch-track': { bgcolor: '#14B8A6' } }}
                    />
                  }
                  label={
                    <Box>
                      <Typography variant="body2" sx={{ fontWeight: 700, color: '#1C1917' }}>
                        I have no work experience
                      </Typography>
                      <Typography variant="caption" sx={{ color: '#44403C' }}>
                        Fresh graduate or career starter? Enable this so AI recommends entry-level jobs for you.
                      </Typography>
                    </Box>
                  }
                />
              </Box>

              {/* ── Experience list (hidden when no-experience is on) ── */}
              {!formData.hasNoExperience && (
                <Box sx={{ ...cardSx }}>
                  <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
                    <Box>
                      <Typography variant="h5" sx={{ fontWeight: 700, color: '#1C1917' }}>Work Experience</Typography>
                      <Typography variant="body2" sx={{ color: '#44403C' }}>Your professional history</Typography>
                    </Box>
                    <Button
                      variant="contained"
                      startIcon={<AddIcon />}
                      onClick={() => setExpDialogOpen(true)}
                      sx={{ background: TEAL_GRADIENT, borderRadius: 2, textTransform: 'none', fontWeight: 600, boxShadow: 'none', '&:hover': { boxShadow: '0 4px 12px rgba(20,184,166,0.35)' } }}
                    >
                      Add Experience
                    </Button>
                  </Box>

                  {experiences.length === 0 ? (
                    <Box sx={{
                      border: '2px dashed #E7E5E4', borderRadius: 3, py: 6,
                      display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 1.5,
                    }}>
                      <Box sx={{ width: 48, height: 48, borderRadius: '50%', bgcolor: '#f1f5f9', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                        <WorkIcon sx={{ color: '#A8A29E', fontSize: 24 }} />
                      </Box>
                      <Typography variant="body1" sx={{ fontWeight: 600, color: '#44403C' }}>No work experience added yet</Typography>
                      <Typography variant="body2" sx={{ color: '#A8A29E', textAlign: 'center', maxWidth: 320 }}>
                        Add your past positions to strengthen your profile and improve AI match scores
                      </Typography>
                      <Button
                        variant="outlined" size="small"
                        onClick={() => setExpDialogOpen(true)}
                        sx={{ mt: 0.5, borderColor: '#14B8A6', color: '#14B8A6', textTransform: 'none', borderRadius: 2 }}
                      >
                        Add Experience
                      </Button>
                    </Box>
                  ) : (
                    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                      {experiences.map((exp) => (
                        <Box key={exp.id} sx={{
                          display: 'flex', gap: 2, p: 3, borderRadius: 2,
                          bgcolor: '#FAFAF9', border: '1px solid #E7E5E4',
                          borderLeft: '4px solid #14B8A6', position: 'relative',
                          transition: 'box-shadow 0.15s',
                          '&:hover': { boxShadow: '0 2px 8px rgba(0,0,0,0.08)' },
                        }}>
                          <Box sx={{ flex: 1, pr: 4 }}>
                            <Typography variant="body1" sx={{ fontWeight: 700, color: '#1C1917', mb: 0.25 }}>{exp.position}</Typography>
                            <Typography variant="body2" sx={{ fontWeight: 600, color: '#14B8A6', mb: 0.5 }}>{exp.company}</Typography>
                            <Typography variant="caption" sx={{ color: '#A8A29E', display: 'block', mb: exp.description ? 1 : 0 }}>
                              {(exp.start_date ?? exp.startDate)?.split('T')[0]} — {(exp.current ?? exp.isCurrent) ? 'Present' : ((exp.end_date ?? exp.endDate)?.split('T')[0] ?? '')}
                            </Typography>
                            {exp.description && (
                              <Typography variant="body2" sx={{ color: '#44403C', lineHeight: 1.6 }}>{exp.description}</Typography>
                            )}
                          </Box>
                          <IconButton size="small" onClick={() => removeExperience(exp.id)} sx={{
                            position: 'absolute', top: 12, right: 12,
                            color: '#A8A29E', '&:hover': { color: '#ef4444', bgcolor: '#fee2e2' },
                          }}>
                            <DeleteIcon fontSize="small" />
                          </IconButton>
                        </Box>
                      ))}
                    </Box>
                  )}
                </Box>
              )}

              {/* ── Other Recommended Sections ── */}
              <Box sx={{ ...cardSx, p: { xs: 2, sm: 3 } }}>
                <Typography variant="h6" sx={{ fontWeight: 700, color: '#1C1917', mb: 0.5 }}>
                  Strengthen Your Profile
                </Typography>
                <Typography variant="body2" sx={{ color: '#44403C', mb: 2.5 }}>
                  A complete profile gets 3× more views from employers.
                </Typography>
                <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.5 }}>
                  {[
                    { emoji: '🎓', label: 'Education', desc: 'Degrees, diplomas or certificates', action: () => setTab(0), btnLabel: 'Add in Basic Info' },
                    { emoji: '💼', label: 'Portfolio / GitHub', desc: 'Link your projects for employers to review', action: () => setTab(0), btnLabel: 'Add Link' },
                    { emoji: '📄', label: 'Resume / CV', desc: 'Upload your CV — AI extracts skills automatically', action: () => setTab(0), btnLabel: 'Upload CV' },
                    { emoji: '🏅', label: 'Certifications', desc: 'AWS, Google, Microsoft and more — add as a skill', action: () => setTab(1), btnLabel: 'Add Skill' },
                  ].map((item) => (
                    <Box key={item.label} sx={{
                      display: 'flex', alignItems: 'center', gap: 2, p: 2,
                      borderRadius: 2, border: '1px solid #E7E5E4', bgcolor: '#fafafa',
                    }}>
                      <Typography sx={{ fontSize: 22, lineHeight: 1 }}>{item.emoji}</Typography>
                      <Box sx={{ flex: 1 }}>
                        <Typography variant="body2" sx={{ fontWeight: 700, color: '#1C1917' }}>{item.label}</Typography>
                        <Typography variant="caption" sx={{ color: '#78716C' }}>{item.desc}</Typography>
                      </Box>
                      <Button size="small" variant="text"
                        onClick={item.action}
                        sx={{ color: '#1B4FDB', textTransform: 'none', fontWeight: 600, whiteSpace: 'nowrap', fontSize: 12 }}>
                        {item.btnLabel}
                      </Button>
                    </Box>
                  ))}
                </Box>
              </Box>
            </Box>
          )}

        </Box>{/* end right column */}
      </Box>{/* end two-column layout */}

      {/* ── Sticky save bar (tab 0, has changes) ── */}
      {tab === 0 && hasChanges && (
        <Box sx={{
          position: 'fixed', bottom: 0, left: 0, right: 0, zIndex: 1200,
          bgcolor: '#fff', borderTop: '1px solid #E7E5E4',
          px: { xs: 2, md: 4 }, py: 1.5,
          display: 'flex', justifyContent: 'space-between', alignItems: 'center',
          boxShadow: '0 -4px 16px rgba(0,0,0,0.08)',
        }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
            <Box sx={{ width: 8, height: 8, borderRadius: '50%', bgcolor: '#f59e0b' }} />
            <Typography variant="body2" sx={{ fontWeight: 600, color: '#92400e' }}>Unsaved changes</Typography>
          </Box>
          <Button
            variant="contained"
            startIcon={saving ? <CircularProgress size={18} color="inherit" /> : <SaveIcon />}
            onClick={handleSaveAll}
            disabled={saving}
            sx={{
              background: TEAL_GRADIENT, borderRadius: 2, textTransform: 'none',
              fontWeight: 600, minWidth: 140, boxShadow: 'none',
              '&:hover': { boxShadow: '0 4px 12px rgba(20,184,166,0.35)' },
              '&.Mui-disabled': { bgcolor: '#D6D3D1', background: '#D6D3D1', color: '#fff' },
            }}
          >
            {saving ? 'Saving…' : 'Save Changes'}
          </Button>
        </Box>
      )}
      {/* Bottom padding to avoid sticky bar overlap */}
      {tab === 0 && hasChanges && <Box sx={{ height: 72 }} />}

      {/* ── Add Skill Dialog ── */}
      <Dialog
        open={skillDialogOpen}
        onClose={() => { setSkillDialogOpen(false); setNewSkill({ name: '', proficiency: 'beginner', years: 0 }); }}
        maxWidth="sm"
        fullWidth
        slotProps={{ paper: { sx: { borderRadius: 3, overflow: 'hidden' } } }}
      >
        {/* Gradient header */}
        <Box sx={{ background: TEAL_GRADIENT, px: 3, py: 2.5 }}>
          <Typography variant="h6" sx={{ color: '#fff', fontWeight: 700 }}>Add New Skill</Typography>
          <Typography variant="body2" sx={{ color: 'rgba(255,255,255,0.8)' }}>Showcase your expertise</Typography>
        </Box>
        <DialogContent sx={{ pt: 3 }}>
          <TextField
            autoFocus fullWidth required label="Skill Name" value={newSkill.name}
            onChange={(e) => setNewSkill({ ...newSkill, name: e.target.value })}
            margin="normal" placeholder="e.g., React, Python, Project Management"
          />
          <TextField
            fullWidth select label="Proficiency Level" value={newSkill.proficiency}
            onChange={(e) => setNewSkill({ ...newSkill, proficiency: e.target.value })}
            margin="normal"
          >
            <MenuItem value="beginner">Beginner (Learning)</MenuItem>
            <MenuItem value="intermediate">Intermediate (Regular use)</MenuItem>
            <MenuItem value="expert">Expert (Advanced, can teach others)</MenuItem>
          </TextField>
          <TextField
            fullWidth label="Years of Experience" type="number" value={newSkill.years}
            onChange={(e) => setNewSkill({ ...newSkill, years: Math.max(0, Math.min(50, parseInt(e.target.value) || 0)) })}
            margin="normal" slotProps={{ htmlInput: { min: 0, max: 50 } }}
            helperText="0–50 years"
          />
        </DialogContent>
        <DialogActions sx={{ p: 2.5, justifyContent: 'flex-end', gap: 1 }}>
          <Button onClick={() => setSkillDialogOpen(false)} sx={{ color: '#44403C', textTransform: 'none' }}>Cancel</Button>
          <Button
            onClick={addSkill}
            variant="contained"
            disabled={addingSkill || !newSkill.name.trim()}
            sx={{ background: TEAL_GRADIENT, borderRadius: 2, textTransform: 'none', fontWeight: 600, boxShadow: 'none', minWidth: 100 }}
          >
            {addingSkill ? <CircularProgress size={22} color="inherit" /> : 'Add Skill'}
          </Button>
        </DialogActions>
      </Dialog>

      {/* ── Add Experience Dialog ── */}
      <Dialog
        open={expDialogOpen}
        onClose={() => { setExpDialogOpen(false); setNewExp({ company: '', position: '', location: '', startDate: '', endDate: '', current: false, description: '' }); }}
        maxWidth="md"
        fullWidth
        slotProps={{ paper: { sx: { borderRadius: 3, overflow: 'hidden' } } }}
      >
        {/* Gradient header */}
        <Box sx={{ background: TEAL_GRADIENT, px: 3, py: 2.5 }}>
          <Typography variant="h6" sx={{ color: '#fff', fontWeight: 700 }}>Add Work Experience</Typography>
          <Typography variant="body2" sx={{ color: 'rgba(255,255,255,0.8)' }}>Build your professional timeline</Typography>
        </Box>
        <DialogContent sx={{ pt: 3 }}>
          <TextField
            autoFocus fullWidth required label="Company Name" value={newExp.company}
            onChange={(e) => setNewExp({ ...newExp, company: e.target.value })}
            margin="normal" placeholder="e.g., Google, Safaricom, Startup Inc."
          />
          <TextField
            fullWidth required label="Position / Job Title" value={newExp.position}
            onChange={(e) => setNewExp({ ...newExp, position: e.target.value })}
            margin="normal" placeholder="e.g., Senior Frontend Developer"
          />
          <TextField
            fullWidth label="Location" value={newExp.location}
            onChange={(e) => setNewExp({ ...newExp, location: e.target.value })}
            margin="normal" placeholder="e.g., Addis Ababa or Remote"
          />
          <TextField
            fullWidth required label="Start Date" type="date" value={newExp.startDate}
            onChange={(e) => setNewExp({ ...newExp, startDate: e.target.value })}
            margin="normal"
            slotProps={{ inputLabel: { shrink: true }, htmlInput: { max: today() } }}
          />
          {!newExp.current && (
            <TextField
              fullWidth required label="End Date" type="date" value={newExp.endDate}
              onChange={(e) => setNewExp({ ...newExp, endDate: e.target.value })}
              margin="normal"
              slotProps={{ inputLabel: { shrink: true }, htmlInput: { max: today(), min: newExp.startDate || undefined } }}
              error={!!(newExp.endDate && newExp.startDate && newExp.endDate < newExp.startDate)}
              helperText={newExp.endDate && newExp.startDate && newExp.endDate < newExp.startDate ? 'End date must be after start date' : ''}
            />
          )}
          <FormControlLabel
            sx={{ mt: 1 }}
            control={
              <Switch
                checked={newExp.current}
                onChange={(e) => setNewExp({ ...newExp, current: e.target.checked, endDate: '' })}
                sx={{ '& .Mui-checked': { color: '#14B8A6' }, '& .Mui-checked + .MuiSwitch-track': { bgcolor: '#14B8A6' } }}
              />
            }
            label="I currently work here"
          />
          <TextField
            fullWidth label="Description" multiline rows={3} value={newExp.description}
            onChange={(e) => setNewExp({ ...newExp, description: e.target.value })}
            margin="normal"
            placeholder="Describe your responsibilities, achievements, and technologies used…"
          />
        </DialogContent>
        <DialogActions sx={{ p: 2.5, justifyContent: 'flex-end', gap: 1 }}>
          <Button onClick={() => setExpDialogOpen(false)} sx={{ color: '#44403C', textTransform: 'none' }}>Cancel</Button>
          <Button
            onClick={addExperience}
            variant="contained"
            disabled={addingExp || !newExp.company.trim() || !newExp.position.trim() || !newExp.startDate || (!newExp.current && !newExp.endDate)}
            sx={{ background: TEAL_GRADIENT, borderRadius: 2, textTransform: 'none', fontWeight: 600, boxShadow: 'none', minWidth: 130 }}
          >
            {addingExp ? <CircularProgress size={22} color="inherit" /> : 'Add Experience'}
          </Button>
        </DialogActions>
      </Dialog>

    </AppShell>
  );
}
