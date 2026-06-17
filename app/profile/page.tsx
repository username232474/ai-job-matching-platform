'use client';

import { useState, useEffect, useCallback } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { useRouter } from 'next/navigation';
import {
  Box, Typography, TextField, Button, Paper, Chip, Dialog, DialogTitle,
  DialogContent, DialogActions, Alert, Tabs, Tab, Grid, Switch,
  FormControlLabel, Divider, MenuItem, LinearProgress, CircularProgress,
  IconButton,
} from '@mui/material';
import AddIcon from '@mui/icons-material/Add';
import DeleteIcon from '@mui/icons-material/Delete';
import SaveIcon from '@mui/icons-material/Save';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import { AppShell } from '@/components/layout/AppShell';
import ResumeUpload from '@/components/ResumeUpload';

interface Skill {
  id: number;
  name: string;
  proficiency: string;
  years_of_experience: number;
}

interface WorkExperience {
  id: string;
  company: string;
  position: string;
  startDate: string;
  endDate: string | null;
  isCurrent: boolean;
  description: string;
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
      // API now returns camelCase keys — use directly
      const profile: ProfileData = data.profile ?? {};
      setFormData(profile);
      setOriginalData(JSON.parse(JSON.stringify(profile))); // deep copy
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

  // Save button is active when ANY field differs from what was loaded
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
        await loadProfile(); // re-load so originalData syncs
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

  const removeSkill = useCallback(async (skillId: number) => {
    try {
      const res = await fetch(`/api/skills?skillId=${skillId}`, { method: 'DELETE' });
      if (res.ok) { await loadProfile(); setSuccess('Skill removed'); setTimeout(() => setSuccess(''), 3000); }
      else setError('Failed to remove skill');
    } catch { setError('Failed to remove skill'); }
  }, [loadProfile]);

  const addExperience = useCallback(async () => {
    const valErr = validateExperience(newExp);
    if (valErr) { setError(valErr); return; }

    setAddingExp(true);
    try {
      const res = await fetch('/api/experience', {
        method: 'POST',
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
      <AppShell maxWidth="lg">
        <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '60vh' }}>
          <CircularProgress />
        </Box>
      </AppShell>
    );
  }

  const isCandidate = user?.role === 'candidate' || user?.role === 'job_seeker';

  return (
    <AppShell maxWidth="lg">
      {/* Back button + header */}
      <Box sx={{ mb: 3, display: 'flex', alignItems: 'center', gap: 1 }}>
        <IconButton onClick={() => router.back()} size="small" sx={{ border: '1px solid #e2e8f0' }}>
          <ArrowBackIcon fontSize="small" />
        </IconButton>
        <Box>
          <Typography variant="h4" sx={{ fontWeight: 700 }}>My Profile</Typography>
          <Typography variant="body2" color="text.secondary">Manage your information and preferences</Typography>
        </Box>
      </Box>

      {error && <Alert severity="error" sx={{ mb: 2 }} onClose={() => setError('')}>{error}</Alert>}
      {success && <Alert severity="success" sx={{ mb: 2 }} onClose={() => setSuccess('')}>{success}</Alert>}

      {/* Save bar — visible only on Basic Info tab, active when form has changes */}
      {tab === 0 && (
        <Paper sx={{ p: 2, mb: 3, display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderRadius: 2 }}>
          <Typography variant="body2" color={hasChanges ? 'warning.main' : 'text.secondary'} sx={{ fontWeight: hasChanges ? 700 : 400 }}>
            {hasChanges ? '● Unsaved changes' : 'No changes'}
          </Typography>
          <Button
            variant="contained"
            startIcon={saving ? <CircularProgress size={18} color="inherit" /> : <SaveIcon />}
            onClick={handleSaveAll}
            disabled={saving || !hasChanges}
            sx={{ background: hasChanges ? 'linear-gradient(135deg,#667eea,#764ba2)' : '#cbd5e1', minWidth: 140 }}
          >
            {saving ? 'Saving…' : 'Save Changes'}
          </Button>
        </Paper>
      )}

      <Paper sx={{ width: '100%', mb: 3, borderRadius: 2 }}>
        <Tabs value={tab} onChange={(_, v) => setTab(v)}>
          <Tab label="Basic Info" />
          <Tab label="Skills" />
          <Tab label="Work Experience" />
        </Tabs>
      </Paper>

      {/* TAB 0 — Basic Info */}
      {tab === 0 && (
        <Paper sx={{ p: 4, borderRadius: 2 }}>
          {isCandidate ? (
            <Grid container spacing={3}>
              {formData.profileComplete != null && (
                <Grid size={{ xs: 12 }}>
                  <Typography variant="subtitle2" color="text.secondary" gutterBottom>
                    Profile Completeness: {formData.profileComplete}%
                  </Typography>
                  <LinearProgress variant="determinate" value={formData.profileComplete} sx={{ height: 8, borderRadius: 4 }} />
                </Grid>
              )}
              <Grid size={{ xs: 12 }}>
                <FormControlLabel
                  control={<Switch checked={!!formData.isAnonymous} onChange={(e) => handleFieldChange('isAnonymous', e.target.checked)} />}
                  label="Anonymous Profile Mode (hides your identity until you apply)"
                />
              </Grid>
              <Grid size={{ xs: 12, sm: 6 }}><TextField fullWidth label="Full Name" value={user?.name || ''} disabled /></Grid>
              <Grid size={{ xs: 12, sm: 6 }}><TextField fullWidth label="Email" value={user?.email || ''} disabled /></Grid>
              <Grid size={{ xs: 12 }}>
                <TextField fullWidth label="Bio" multiline rows={3} value={formData.bio || ''}
                  onChange={(e) => handleFieldChange('bio', e.target.value)}
                  placeholder="Tell employers about yourself…" />
              </Grid>
              <Grid size={{ xs: 12, sm: 6 }}>
                <TextField fullWidth label="Location" value={formData.location || ''}
                  onChange={(e) => handleFieldChange('location', e.target.value)} placeholder="e.g., Addis Ababa, Ethiopia" />
              </Grid>
              <Grid size={{ xs: 12, sm: 6 }}>
                <TextField fullWidth label="Phone" value={formData.phone || ''}
                  onChange={(e) => handleFieldChange('phone', e.target.value)}
                  placeholder="+251 91 123 4567"
                  error={!!formData.phone && !PHONE_RE.test(formData.phone)}
                  helperText={formData.phone && !PHONE_RE.test(formData.phone) ? 'Invalid phone number' : ''} />
              </Grid>
              <Grid size={{ xs: 12, sm: 6 }}>
                <TextField fullWidth label="Website / Portfolio" value={formData.website || ''}
                  onChange={(e) => handleFieldChange('website', e.target.value)}
                  placeholder="https://yourportfolio.com"
                  error={!!formData.website && !URL_RE.test(formData.website)}
                  helperText={formData.website && !URL_RE.test(formData.website) ? 'Must start with https://' : ''} />
              </Grid>
              <Grid size={{ xs: 12 }}>
                <ResumeUpload
                  currentResumeUrl={formData.resumeUrl || null}
                  onUploadComplete={(url) => handleFieldChange('resumeUrl', url)}
                  onDelete={() => handleFieldChange('resumeUrl', '')}
                />
              </Grid>
              <Grid size={{ xs: 12, sm: 6 }}>
                <TextField fullWidth label="GitHub URL" value={formData.githubUrl || ''}
                  onChange={(e) => handleFieldChange('githubUrl', e.target.value)}
                  placeholder="https://github.com/yourusername"
                  error={!!formData.githubUrl && !URL_RE.test(formData.githubUrl)}
                  helperText={formData.githubUrl && !URL_RE.test(formData.githubUrl) ? 'Must start with https://' : ''} />
              </Grid>
              <Grid size={{ xs: 12, sm: 6 }}>
                <TextField fullWidth label="LinkedIn URL" value={formData.linkedinUrl || ''}
                  onChange={(e) => handleFieldChange('linkedinUrl', e.target.value)}
                  placeholder="https://linkedin.com/in/yourusername"
                  error={!!formData.linkedinUrl && !URL_RE.test(formData.linkedinUrl)}
                  helperText={formData.linkedinUrl && !URL_RE.test(formData.linkedinUrl) ? 'Must start with https://' : ''} />
              </Grid>
              <Grid size={{ xs: 12 }}><Divider sx={{ my: 1 }} /><Typography variant="h6" gutterBottom>Job Preferences</Typography></Grid>
              <Grid size={{ xs: 6, sm: 3 }}>
                <TextField fullWidth type="number" label="Min Salary ($)" value={formData.salaryMin ?? ''}
                  onChange={(e) => handleFieldChange('salaryMin', e.target.value ? parseFloat(e.target.value) : null)}
                  slotProps={{ htmlInput: { min: 0 } }} />
              </Grid>
              <Grid size={{ xs: 6, sm: 3 }}>
                <TextField fullWidth type="number" label="Max Salary ($)" value={formData.salaryMax ?? ''}
                  onChange={(e) => handleFieldChange('salaryMax', e.target.value ? parseFloat(e.target.value) : null)}
                  slotProps={{ htmlInput: { min: 0 } }}
                  error={!!(formData.salaryMin && formData.salaryMax && formData.salaryMin > formData.salaryMax)}
                  helperText={formData.salaryMin && formData.salaryMax && formData.salaryMin > formData.salaryMax ? 'Must be ≥ min' : ''} />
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
            <Grid container spacing={3}>
              <Grid size={{ xs: 12 }}><TextField fullWidth label="Company Name" value={formData.companyName || ''} onChange={(e) => handleFieldChange('companyName', e.target.value)} /></Grid>
              <Grid size={{ xs: 12, sm: 6 }}><TextField fullWidth label="Company Size" value={formData.companySize || ''} onChange={(e) => handleFieldChange('companySize', e.target.value)} placeholder="e.g., 1-10, 51-200" /></Grid>
              <Grid size={{ xs: 12, sm: 6 }}><TextField fullWidth label="Industry" value={formData.industry || ''} onChange={(e) => handleFieldChange('industry', e.target.value)} /></Grid>
              <Grid size={{ xs: 12 }}>
                <TextField fullWidth label="Website URL" value={formData.website || ''} onChange={(e) => handleFieldChange('website', e.target.value)}
                  placeholder="https://yourcompany.com"
                  error={!!formData.website && !URL_RE.test(formData.website)}
                  helperText={formData.website && !URL_RE.test(formData.website) ? 'Must start with https://' : ''} />
              </Grid>
              <Grid size={{ xs: 12 }}><TextField fullWidth label="Location" value={formData.location || ''} onChange={(e) => handleFieldChange('location', e.target.value)} /></Grid>
              <Grid size={{ xs: 12 }}><TextField fullWidth multiline rows={4} label="Company Description" value={formData.description || ''} onChange={(e) => handleFieldChange('description', e.target.value)} /></Grid>
            </Grid>
          )}
        </Paper>
      )}

      {/* TAB 1 — Skills */}
      {tab === 1 && (
        <Paper sx={{ p: 4, borderRadius: 2 }}>
          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
            <Typography variant="h6" sx={{ fontWeight: 600 }}>My Skills</Typography>
            <Button variant="contained" startIcon={<AddIcon />} onClick={() => setSkillDialogOpen(true)}
              sx={{ background: 'linear-gradient(135deg,#667eea,#764ba2)' }}>
              Add Skill
            </Button>
          </Box>
          <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1.5 }}>
            {skills.map((skill) => (
              <Chip key={skill.id}
                label={`${skill.name}${skill.proficiency ? ` · ${skill.proficiency}` : ''}`}
                onDelete={() => removeSkill(skill.id)}
                deleteIcon={<DeleteIcon />}
                color="primary" variant="outlined"
                sx={{ borderRadius: 2, fontSize: '0.9rem', py: 0.5 }} />
            ))}
            {skills.length === 0 && (
              <Typography color="text.secondary" sx={{ py: 4, textAlign: 'center', width: '100%' }}>
                No skills added yet. Click "Add Skill" to get started.
              </Typography>
            )}
          </Box>
        </Paper>
      )}

      {/* TAB 2 — Work Experience */}
      {tab === 2 && (
        <Paper sx={{ p: 4, borderRadius: 2 }}>
          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
            <Typography variant="h6" sx={{ fontWeight: 600 }}>Work Experience</Typography>
            <Button variant="contained" startIcon={<AddIcon />} onClick={() => setExpDialogOpen(true)}
              sx={{ background: 'linear-gradient(135deg,#667eea,#764ba2)' }}>
              Add Experience
            </Button>
          </Box>
          {experiences.map((exp) => (
            <Paper key={exp.id} sx={{ p: 3, mb: 2, bgcolor: '#f8fafc', borderRadius: 2, position: 'relative', '&:hover': { boxShadow: 2 } }}>
              <IconButton size="small" sx={{ position: 'absolute', top: 8, right: 8 }} onClick={() => removeExperience(exp.id)}>
                <DeleteIcon fontSize="small" />
              </IconButton>
              <Typography variant="h6" sx={{ fontWeight: 600, pr: 5, mb: 0.5 }}>{exp.position}</Typography>
              <Typography sx={{ color: '#667eea', fontWeight: 500, mb: 0.5 }}>
                {exp.company}
              </Typography>
              <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
                {exp.startDate?.split('T')[0]} — {exp.isCurrent ? 'Present' : (exp.endDate?.split('T')[0] ?? '')}
              </Typography>
              {exp.description && <Typography variant="body2" sx={{ color: '#334155' }}>{exp.description}</Typography>}
            </Paper>
          ))}
          {experiences.length === 0 && (
            <Typography color="text.secondary" sx={{ py: 4, textAlign: 'center' }}>
              No work experience added yet. Click "Add Experience" to get started.
            </Typography>
          )}
        </Paper>
      )}

      {/* ── Add Skill Dialog ── */}
      <Dialog open={skillDialogOpen} onClose={() => { setSkillDialogOpen(false); setNewSkill({ name: '', proficiency: 'beginner', years: 0 }); }} maxWidth="sm" fullWidth>
        <DialogTitle sx={{ fontWeight: 700 }}>Add New Skill</DialogTitle>
        <DialogContent>
          <TextField autoFocus fullWidth required label="Skill Name" value={newSkill.name}
            onChange={(e) => setNewSkill({ ...newSkill, name: e.target.value })}
            margin="normal" placeholder="e.g., React, Python, Project Management" />
          <TextField fullWidth select label="Proficiency Level" value={newSkill.proficiency}
            onChange={(e) => setNewSkill({ ...newSkill, proficiency: e.target.value })} margin="normal">
            <MenuItem value="beginner">Beginner (Learning)</MenuItem>
            <MenuItem value="intermediate">Intermediate (Regular use)</MenuItem>
            <MenuItem value="expert">Expert (Advanced, can teach others)</MenuItem>
          </TextField>
          <TextField fullWidth label="Years of Experience" type="number" value={newSkill.years}
            onChange={(e) => setNewSkill({ ...newSkill, years: Math.max(0, Math.min(50, parseInt(e.target.value) || 0)) })}
            margin="normal" slotProps={{ htmlInput: { min: 0, max: 50 } }}
            helperText="0–50 years" />
        </DialogContent>
        <DialogActions sx={{ p: 2.5 }}>
          <Button onClick={() => setSkillDialogOpen(false)}>Cancel</Button>
          <Button onClick={addSkill} variant="contained" disabled={addingSkill || !newSkill.name.trim()}
            sx={{ background: 'linear-gradient(135deg,#667eea,#764ba2)' }}>
            {addingSkill ? <CircularProgress size={22} /> : 'Add Skill'}
          </Button>
        </DialogActions>
      </Dialog>

      {/* ── Add Experience Dialog ── */}
      <Dialog open={expDialogOpen} onClose={() => { setExpDialogOpen(false); setNewExp({ company: '', position: '', location: '', startDate: '', endDate: '', current: false, description: '' }); }} maxWidth="md" fullWidth>
        <DialogTitle sx={{ fontWeight: 700 }}>Add Work Experience</DialogTitle>
        <DialogContent>
          <TextField autoFocus fullWidth required label="Company Name" value={newExp.company}
            onChange={(e) => setNewExp({ ...newExp, company: e.target.value })} margin="normal"
            placeholder="e.g., Google, Safaricom, Startup Inc." />
          <TextField fullWidth required label="Position / Job Title" value={newExp.position}
            onChange={(e) => setNewExp({ ...newExp, position: e.target.value })} margin="normal"
            placeholder="e.g., Senior Frontend Developer" />
          <TextField fullWidth label="Location" value={newExp.location}
            onChange={(e) => setNewExp({ ...newExp, location: e.target.value })} margin="normal"
            placeholder="e.g., Addis Ababa or Remote" />
          <TextField fullWidth required label="Start Date" type="date" value={newExp.startDate}
            onChange={(e) => setNewExp({ ...newExp, startDate: e.target.value })} margin="normal"
            slotProps={{ inputLabel: { shrink: true }, htmlInput: { max: today() } }} />
          {!newExp.current && (
            <TextField fullWidth required label="End Date" type="date" value={newExp.endDate}
              onChange={(e) => setNewExp({ ...newExp, endDate: e.target.value })} margin="normal"
              slotProps={{ inputLabel: { shrink: true }, htmlInput: { max: today(), min: newExp.startDate || undefined } }}
              error={!!(newExp.endDate && newExp.startDate && newExp.endDate < newExp.startDate)}
              helperText={newExp.endDate && newExp.startDate && newExp.endDate < newExp.startDate ? 'End date must be after start date' : ''} />
          )}
          <FormControlLabel sx={{ mt: 1 }}
            control={<Switch checked={newExp.current} onChange={(e) => setNewExp({ ...newExp, current: e.target.checked, endDate: '' })} />}
            label="I currently work here" />
          <TextField fullWidth label="Description" multiline rows={3} value={newExp.description}
            onChange={(e) => setNewExp({ ...newExp, description: e.target.value })} margin="normal"
            placeholder="Describe your responsibilities, achievements, and technologies used…" />
        </DialogContent>
        <DialogActions sx={{ p: 2.5 }}>
          <Button onClick={() => setExpDialogOpen(false)}>Cancel</Button>
          <Button onClick={addExperience} variant="contained"
            disabled={addingExp || !newExp.company.trim() || !newExp.position.trim() || !newExp.startDate || (!newExp.current && !newExp.endDate)}
            sx={{ background: 'linear-gradient(135deg,#667eea,#764ba2)' }}>
            {addingExp ? <CircularProgress size={22} /> : 'Add Experience'}
          </Button>
        </DialogActions>
      </Dialog>
    </AppShell>
  );
}
