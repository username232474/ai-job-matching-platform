'use client';

import { useState, useEffect, useCallback } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { useRouter } from 'next/navigation';
import {
  Box,
  Typography,
  TextField,
  Button,
  Paper,
  Chip,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Alert,
  Tabs,
  Tab,
  Grid,
  Switch,
  FormControlLabel,
  Divider,
  MenuItem,
  LinearProgress,
  CircularProgress,
  IconButton,
} from '@mui/material';
import AddIcon from '@mui/icons-material/Add';
import DeleteIcon from '@mui/icons-material/Delete';
import SaveIcon from '@mui/icons-material/Save';
import { AppShell } from '@/components/layout/AppShell';
import ResumeUpload from '@/components/ResumeUpload';

interface Skill {
  id: number;
  name: string;
  proficiency: string;
  years_of_experience: number;
}

interface WorkExperience {
  id: number;
  company: string;
  position: string;
  location: string;
  start_date: string;
  end_date: string | null;
  current: boolean;
  description: string;
}

interface ProfileData {
  bio?: string;
  location?: string;
  phone?: string;
  website?: string;
  githubUrl?: string;
  github_url?: string;
  linkedinUrl?: string;
  linkedin_url?: string;
  salaryMin?: number;
  salaryMax?: number;
  jobType?: string;
  workMode?: string;
  experienceLevel?: string;
  isAnonymous?: boolean;
  resumeUrl?: string;
  resume_url?: string;
  profileComplete?: number;
  companyName?: string;
  companySize?: string;
  industry?: string;
  logo?: string;
  description?: string;
}

export default function ProfilePage() {
  const { user, loading: authLoading } = useAuth();
  const router = useRouter();
  const [tab, setTab] = useState(0);

  // Form state
  const [formData, setFormData] = useState<ProfileData>({});
  const [originalData, setOriginalData] = useState<ProfileData>({});
  const [skills, setSkills] = useState<Skill[]>([]);
  const [experiences, setExperiences] = useState<WorkExperience[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  // Dialog states
  const [skillDialogOpen, setSkillDialogOpen] = useState(false);
  const [expDialogOpen, setExpDialogOpen] = useState(false);
  const [newSkill, setNewSkill] = useState({ name: '', proficiency: 'beginner', years: 0 });
  const [newExp, setNewExp] = useState({
    company: '',
    position: '',
    location: '',
    startDate: '',
    endDate: '',
    current: false,
    description: '',
  });
  const [addingSkill, setAddingSkill] = useState(false);
  const [addingExp, setAddingExp] = useState(false);

  // Load profile data
  const loadProfile = useCallback(async () => {
    try {
      const response = await fetch('/api/profile');
      const data = await response.json();
      const profileData = data.profile ?? {};

      setFormData(profileData);
      setOriginalData(profileData);
      setSkills(data.skills || []);
      setExperiences(data.workExperience || []);
    } catch {
      setError('Failed to load profile');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!authLoading && !user) {
      router.push('/login');
    }
    if (user) {
      loadProfile();
    }
  }, [user, authLoading, router, loadProfile]);

  // Check if form has changes (inline comparison)
  const hasChanges = JSON.stringify(formData) !== JSON.stringify(originalData);

  // Save all changes at once
  const handleSaveAll = useCallback(async () => {
    if (!hasChanges) {
      setSuccess('No changes to save');
      setTimeout(() => setSuccess(''), 2000);
      return;
    }

    setSaving(true);
    setError('');

    try {
      const response = await fetch('/api/profile', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData),
      });

      if (response.ok) {
        setOriginalData({ ...formData });
        setSuccess('Profile saved successfully!');
        setTimeout(() => setSuccess(''), 3000);
        loadProfile();
      } else {
        const data = await response.json();
        setError(data.error || 'Failed to save profile');
      }
    } catch {
      setError('Failed to save profile');
    } finally {
      setSaving(false);
    }
  }, [formData, originalData, loadProfile]);

  // Handle single field change
  const handleFieldChange = useCallback((field: string, value: any) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
  }, []);

  // Handle switch change
  const handleSwitchChange = useCallback((field: string, value: any) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
  }, []);

  // Add Skill
  const addSkill = useCallback(async () => {
    if (!newSkill.name.trim()) {
      setError('Skill name is required');
      return;
    }

    setAddingSkill(true);
    try {
      const response = await fetch('/api/skills', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          skillName: newSkill.name,
          proficiency: newSkill.proficiency,
          yearsOfExperience: newSkill.years,
        }),
      });

      if (response.ok) {
        setSkillDialogOpen(false);
        setNewSkill({ name: '', proficiency: 'beginner', years: 0 });
        await loadProfile();
        setSuccess('Skill added successfully!');
        setTimeout(() => setSuccess(''), 3000);
      } else {
        const data = await response.json();
        setError(data.error || 'Failed to add skill');
      }
    } catch {
      setError('Failed to add skill');
    } finally {
      setAddingSkill(false);
    }
  }, [newSkill, loadProfile]);

  // Remove Skill
  const removeSkill = useCallback(
    async (skillId: number) => {
      try {
        const response = await fetch(`/api/skills?skillId=${skillId}`, {
          method: 'DELETE',
        });

        if (response.ok) {
          await loadProfile();
          setSuccess('Skill removed');
          setTimeout(() => setSuccess(''), 3000);
        } else {
          setError('Failed to remove skill');
        }
      } catch {
        setError('Failed to remove skill');
      }
    },
    [loadProfile]
  );

  // Add Experience
  const addExperience = useCallback(async () => {
    const { company, position, startDate, current, endDate, location, description } = newExp;

    if (!company.trim()) {
      setError('Company name is required');
      return;
    }
    if (!position.trim()) {
      setError('Position is required');
      return;
    }
    if (!startDate) {
      setError('Start date is required');
      return;
    }

    setAddingExp(true);
    try {
      const response = await fetch('/api/experience', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          company,
          position,
          location,
          startDate,
          endDate: current ? null : endDate,
          current,
          description,
        }),
      });

      if (response.ok) {
        setExpDialogOpen(false);
        setNewExp({
          company: '',
          position: '',
          location: '',
          startDate: '',
          endDate: '',
          current: false,
          description: '',
        });
        await loadProfile();
        setSuccess('Experience added successfully!');
        setTimeout(() => setSuccess(''), 3000);
      } else {
        const data = await response.json();
        setError(data.error || 'Failed to add experience');
      }
    } catch {
      setError('Failed to add experience');
    } finally {
      setAddingExp(false);
    }
  }, [newExp, loadProfile]);

  // Remove Experience
  const removeExperience = useCallback(
    async (expId: number) => {
      try {
        const response = await fetch(`/api/experience?experienceId=${expId}`, {
          method: 'DELETE',
        });

        if (response.ok) {
          await loadProfile();
          setSuccess('Experience removed');
          setTimeout(() => setSuccess(''), 3000);
        } else {
          setError('Failed to remove experience');
        }
      } catch {
        setError('Failed to remove experience');
      }
    },
    [loadProfile]
  );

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
      <Box sx={{ mb: 4 }}>
        <Typography variant="h4" sx={{ fontWeight: 700, color: '#1e293b' }}>
          My Profile
        </Typography>
        <Typography variant="body1" color="text.secondary">
          Manage your profile information and preferences
        </Typography>
      </Box>

      {error && (
        <Alert severity="error" sx={{ mb: 3 }} onClose={() => setError('')}>
          {error}
        </Alert>
      )}

      {success && (
        <Alert severity="success" sx={{ mb: 3 }} onClose={() => setSuccess('')}>
          {success}
        </Alert>
      )}

      {/* Save Button Bar */}
      <Paper sx={{ p: 2, mb: 3, display: 'flex', justifyContent: 'flex-end', borderRadius: 2 }}>
        <Button
          variant="contained"
          startIcon={saving ? <CircularProgress size={20} color="inherit" /> : <SaveIcon />}
          onClick={handleSaveAll}
          disabled={saving || !hasChanges}
          sx={{
            py: 1,
            px: 4,
            borderRadius: 2,
            background: hasChanges
              ? 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)'
              : '#cbd5e1',
          }}
        >
          {saving ? 'Saving...' : 'Save Changes'}
        </Button>
      </Paper>

      <Paper sx={{ width: '100%', mb: 4, borderRadius: 2 }}>
        <Tabs value={tab} onChange={(_, v) => setTab(v)}>
          <Tab label="Basic Info" />
          <Tab label="Skills" />
          <Tab label="Work Experience" />
        </Tabs>
      </Paper>

      <Box>
        {/* Tab 0: Basic Info */}
        {tab === 0 && (
          <Paper sx={{ p: 4, borderRadius: 2 }}>
            {isCandidate ? (
              <Grid container spacing={3}>
                {formData.profileComplete != null && (
                  <Grid size={{ xs: 12 }}>
                    <Typography variant="subtitle2" color="text.secondary" gutterBottom>
                      Profile Completeness: {formData.profileComplete}%
                    </Typography>
                    <LinearProgress
                      variant="determinate"
                      value={formData.profileComplete}
                      sx={{ height: 8, borderRadius: 4 }}
                    />
                  </Grid>
                )}

                <Grid size={{ xs: 12 }}>
                  <FormControlLabel
                    control={
                      <Switch
                        checked={formData.isAnonymous === true}
                        onChange={(e) => handleSwitchChange('isAnonymous', e.target.checked)}
                      />
                    }
                    label="Anonymous Profile Mode (Hides your identity from employers until you apply)"
                  />
                </Grid>

                <Grid size={{ xs: 12, sm: 6 }}>
                  <TextField fullWidth label="Full Name" value={user?.name || ''} disabled />
                </Grid>

                <Grid size={{ xs: 12, sm: 6 }}>
                  <TextField fullWidth label="Email" value={user?.email || ''} disabled />
                </Grid>

                <Grid size={{ xs: 12 }}>
                  <TextField
                    fullWidth
                    label="Bio"
                    multiline
                    rows={3}
                    value={formData.bio || ''}
                    onChange={(e) => handleFieldChange('bio', e.target.value)}
                    placeholder="Tell employers about yourself, your experience, and what you're looking for..."
                  />
                </Grid>

                <Grid size={{ xs: 12, sm: 6 }}>
                  <TextField
                    fullWidth
                    label="Location"
                    value={formData.location || ''}
                    onChange={(e) => handleFieldChange('location', e.target.value)}
                    placeholder="e.g., New York, NY or Remote"
                  />
                </Grid>

                <Grid size={{ xs: 12, sm: 6 }}>
                  <TextField
                    fullWidth
                    label="Phone"
                    value={formData.phone || ''}
                    onChange={(e) => handleFieldChange('phone', e.target.value)}
                    placeholder="e.g., +1 (555) 123-4567"
                  />
                </Grid>

                <Grid size={{ xs: 12, sm: 6 }}>
                  <TextField
                    fullWidth
                    label="Website / Portfolio"
                    value={formData.website || ''}
                    onChange={(e) => handleFieldChange('website', e.target.value)}
                    placeholder="https://yourportfolio.com"
                  />
                </Grid>

                <Grid size={{ xs: 12 }}>
                  <ResumeUpload
                    currentResumeUrl={formData.resumeUrl || formData.resume_url || null}
                    onUploadComplete={(url) => handleFieldChange('resumeUrl', url)}
                    onDelete={() => handleFieldChange('resumeUrl', '')}
                  />
                </Grid>

                <Grid size={{ xs: 12, sm: 6 }}>
                  <TextField
                    fullWidth
                    label="GitHub URL"
                    value={formData.githubUrl || formData.github_url || ''}
                    onChange={(e) => handleFieldChange('githubUrl', e.target.value)}
                    placeholder="https://github.com/yourusername"
                  />
                </Grid>

                <Grid size={{ xs: 12, sm: 6 }}>
                  <TextField
                    fullWidth
                    label="LinkedIn URL"
                    value={formData.linkedinUrl || formData.linkedin_url || ''}
                    onChange={(e) => handleFieldChange('linkedinUrl', e.target.value)}
                    placeholder="https://linkedin.com/in/yourusername"
                  />
                </Grid>

                <Grid size={{ xs: 12 }}>
                  <Divider sx={{ my: 2 }} />
                  <Typography variant="h6" gutterBottom>
                    Job Preferences
                  </Typography>
                </Grid>

                <Grid size={{ xs: 6, sm: 3 }}>
                  <TextField
                    fullWidth
                    type="number"
                    label="Min Salary"
                    value={formData.salaryMin ?? ''}
                    onChange={(e) =>
                      handleFieldChange('salaryMin', e.target.value ? parseFloat(e.target.value) : null)
                    }
                    margin="normal"
                    slotProps={{ htmlInput: { min: 0 } }}
                  />
                </Grid>

                <Grid size={{ xs: 6, sm: 3 }}>
                  <TextField
                    fullWidth
                    type="number"
                    label="Max Salary"
                    value={formData.salaryMax ?? ''}
                    onChange={(e) =>
                      handleFieldChange('salaryMax', e.target.value ? parseFloat(e.target.value) : null)
                    }
                    margin="normal"
                    slotProps={{ htmlInput: { min: 0 } }}
                  />
                </Grid>

                <Grid size={{ xs: 12, sm: 3 }}>
                  <TextField
                    fullWidth
                    select
                    label="Job Type"
                    value={formData.jobType || ''}
                    onChange={(e) => handleFieldChange('jobType', e.target.value)}
                  >
                    <MenuItem value="">Not specified</MenuItem>
                    <MenuItem value="full-time">Full-time</MenuItem>
                    <MenuItem value="part-time">Part-time</MenuItem>
                    <MenuItem value="contract">Contract</MenuItem>
                    <MenuItem value="internship">Internship</MenuItem>
                  </TextField>
                </Grid>

                <Grid size={{ xs: 12, sm: 3 }}>
                  <TextField
                    fullWidth
                    select
                    label="Work Mode"
                    value={formData.workMode || ''}
                    onChange={(e) => handleFieldChange('workMode', e.target.value)}
                  >
                    <MenuItem value="">Not specified</MenuItem>
                    <MenuItem value="onsite">On-site</MenuItem>
                    <MenuItem value="hybrid">Hybrid</MenuItem>
                    <MenuItem value="remote">Remote</MenuItem>
                  </TextField>
                </Grid>

                <Grid size={{ xs: 12 }}>
                  <TextField
                    fullWidth
                    select
                    label="Experience Level"
                    value={formData.experienceLevel || ''}
                    onChange={(e) => handleFieldChange('experienceLevel', e.target.value)}
                  >
                    <MenuItem value="">Not specified</MenuItem>
                    <MenuItem value="entry">Entry Level (0-2 years)</MenuItem>
                    <MenuItem value="mid">Mid Level (3-5 years)</MenuItem>
                    <MenuItem value="senior">Senior Level (6-9 years)</MenuItem>
                    <MenuItem value="lead">Lead / Executive (10+ years)</MenuItem>
                  </TextField>
                </Grid>
              </Grid>
            ) : (
              <Grid container spacing={3}>
                <Grid size={{ xs: 12 }}>
                  <TextField
                    fullWidth
                    label="Company Name"
                    value={formData.companyName || ''}
                    onChange={(e) => handleFieldChange('companyName', e.target.value)}
                  />
                </Grid>
                <Grid size={{ xs: 12, sm: 6 }}>
                  <TextField
                    fullWidth
                    label="Company Size"
                    value={formData.companySize || ''}
                    onChange={(e) => handleFieldChange('companySize', e.target.value)}
                    placeholder="e.g., 1-10, 11-50, 51-200, 201-500, 500+"
                  />
                </Grid>
                <Grid size={{ xs: 12, sm: 6 }}>
                  <TextField
                    fullWidth
                    label="Industry"
                    value={formData.industry || ''}
                    onChange={(e) => handleFieldChange('industry', e.target.value)}
                    placeholder="e.g., Technology, Healthcare, Finance"
                  />
                </Grid>
                <Grid size={{ xs: 12 }}>
                  <TextField
                    fullWidth
                    label="Website URL"
                    value={formData.website || ''}
                    onChange={(e) => handleFieldChange('website', e.target.value)}
                    placeholder="https://www.yourcompany.com"
                  />
                </Grid>
                <Grid size={{ xs: 12 }}>
                  <TextField
                    fullWidth
                    label="Logo URL"
                    value={formData.logo || ''}
                    onChange={(e) => handleFieldChange('logo', e.target.value)}
                    placeholder="https://www.yourcompany.com/logo.png"
                  />
                </Grid>
                <Grid size={{ xs: 12 }}>
                  <TextField
                    fullWidth
                    label="Location"
                    value={formData.location || ''}
                    onChange={(e) => handleFieldChange('location', e.target.value)}
                    placeholder="City, Country"
                  />
                </Grid>
                <Grid size={{ xs: 12 }}>
                  <TextField
                    fullWidth
                    label="Company Description"
                    multiline
                    rows={4}
                    value={formData.description || ''}
                    onChange={(e) => handleFieldChange('description', e.target.value)}
                    placeholder="Tell candidates about your company, mission, and culture..."
                  />
                </Grid>
              </Grid>
            )}
          </Paper>
        )}

        {/* Tab 1: Skills */}
        {tab === 1 && (
          <Paper sx={{ p: 4, borderRadius: 2 }}>
            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
              <Typography variant="h6" sx={{ fontWeight: 600 }}>
                My Skills
              </Typography>
              <Button
                variant="contained"
                startIcon={<AddIcon />}
                onClick={() => setSkillDialogOpen(true)}
                sx={{
                  borderRadius: 2,
                  background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
                }}
              >
                Add Skill
              </Button>
            </Box>

            <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1.5 }}>
              {skills.map((skill) => (
                <Chip
                  key={skill.id}
                  label={`${skill.name} (${skill.proficiency})`}
                  onDelete={() => removeSkill(skill.id)}
                  deleteIcon={<DeleteIcon />}
                  color="primary"
                  variant="outlined"
                  sx={{ borderRadius: 2, fontSize: '0.9rem', py: 0.5 }}
                />
              ))}
              {skills.length === 0 && (
                <Typography color="textSecondary" sx={{ py: 4, textAlign: 'center', width: '100%' }}>
                  No skills added yet. Click &quot;Add Skill&quot; to get started.
                </Typography>
              )}
            </Box>
          </Paper>
        )}

        {/* Tab 2: Work Experience */}
        {tab === 2 && (
          <Paper sx={{ p: 4, borderRadius: 2 }}>
            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
              <Typography variant="h6" sx={{ fontWeight: 600 }}>
                Work Experience
              </Typography>
              <Button
                variant="contained"
                startIcon={<AddIcon />}
                onClick={() => setExpDialogOpen(true)}
                sx={{
                  borderRadius: 2,
                  background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
                }}
              >
                Add Experience
              </Button>
            </Box>

            {experiences.map((exp) => (
              <Paper
                key={exp.id}
                sx={{
                  p: 3,
                  mb: 2,
                  bgcolor: '#f8fafc',
                  borderRadius: 2,
                  position: 'relative',
                  '&:hover': { boxShadow: 2 },
                }}
              >
                <IconButton
                  size="small"
                  sx={{ position: 'absolute', top: 8, right: 8 }}
                  onClick={() => removeExperience(exp.id)}
                >
                  <DeleteIcon fontSize="small" />
                </IconButton>
                <Typography variant="h6" sx={{ fontWeight: 600, pr: 5, mb: 0.5 }}>
                  {exp.position}
                </Typography>
                <Typography sx={{ color: '#667eea', fontWeight: 500, mb: 1 }}>
                  {exp.company} {exp.location && `• ${exp.location}`}
                </Typography>
                <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
                  {exp.start_date?.split('T')[0]} - {exp.current ? 'Present' : exp.end_date?.split('T')[0]}
                </Typography>
                <Typography variant="body2" sx={{ color: '#334155' }}>
                  {exp.description}
                </Typography>
              </Paper>
            ))}

            {experiences.length === 0 && (
              <Typography color="textSecondary" sx={{ py: 4, textAlign: 'center', width: '100%' }}>
                No work experience added yet. Click &quot;Add Experience&quot; to get started.
              </Typography>
            )}
          </Paper>
        )}
      </Box>

      {/* Add Skill Dialog */}
      <Dialog open={skillDialogOpen} onClose={() => setSkillDialogOpen(false)} maxWidth="sm" fullWidth>
        <DialogTitle sx={{ fontWeight: 600 }}>Add New Skill</DialogTitle>
        <DialogContent>
          <TextField
            fullWidth
            label="Skill Name"
            value={newSkill.name}
            onChange={(e) => setNewSkill({ ...newSkill, name: e.target.value })}
            margin="normal"
            placeholder="e.g., React, Python, Project Management"
            required
          />
          <TextField
            fullWidth
            select
            label="Proficiency Level"
            value={newSkill.proficiency}
            onChange={(e) => setNewSkill({ ...newSkill, proficiency: e.target.value })}
            margin="normal"
          >
            <MenuItem value="beginner">Beginner (Learning)</MenuItem>
            <MenuItem value="intermediate">Intermediate (Regular use)</MenuItem>
            <MenuItem value="expert">Expert (Advanced, can teach others)</MenuItem>
          </TextField>
          <TextField
            fullWidth
            label="Years of Experience"
            type="number"
            value={newSkill.years}
            onChange={(e) => setNewSkill({ ...newSkill, years: parseInt(e.target.value) || 0 })}
            margin="normal"
            slotProps={{ htmlInput: { min: 0, max: 50 } }}
          />
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setSkillDialogOpen(false)}>Cancel</Button>
          <Button
            onClick={addSkill}
            variant="contained"
            disabled={addingSkill || !newSkill.name.trim()}
          >
            {addingSkill ? <CircularProgress size={24} /> : 'Add Skill'}
          </Button>
        </DialogActions>
      </Dialog>

      {/* Add Experience Dialog */}
      <Dialog open={expDialogOpen} onClose={() => setExpDialogOpen(false)} maxWidth="md" fullWidth>
        <DialogTitle sx={{ fontWeight: 600 }}>Add Work Experience</DialogTitle>
        <DialogContent>
          <TextField
            fullWidth
            label="Company Name"
            value={newExp.company}
            onChange={(e) => setNewExp({ ...newExp, company: e.target.value })}
            margin="normal"
            required
            placeholder="e.g., Google, Microsoft, Startup Inc."
          />
          <TextField
            fullWidth
            label="Position / Job Title"
            value={newExp.position}
            onChange={(e) => setNewExp({ ...newExp, position: e.target.value })}
            margin="normal"
            required
            placeholder="e.g., Senior Frontend Developer"
          />
          <TextField
            fullWidth
            label="Location"
            value={newExp.location}
            onChange={(e) => setNewExp({ ...newExp, location: e.target.value })}
            margin="normal"
            placeholder="e.g., San Francisco, CA or Remote"
          />
          <TextField
            fullWidth
            label="Start Date"
            type="date"
            value={newExp.startDate}
            onChange={(e) => setNewExp({ ...newExp, startDate: e.target.value })}
            margin="normal"
            slotProps={{ inputLabel: { shrink: true } }}
            required
          />
          <TextField
            fullWidth
            label="End Date"
            type="date"
            value={newExp.endDate}
            onChange={(e) => setNewExp({ ...newExp, endDate: e.target.value })}
            margin="normal"
            slotProps={{ inputLabel: { shrink: true } }}
            disabled={newExp.current}
          />
          <Box sx={{ display: 'flex', alignItems: 'center', mt: 2, mb: 2 }}>
            <input
              type="checkbox"
              checked={newExp.current}
              onChange={(e) => setNewExp({ ...newExp, current: e.target.checked, endDate: '' })}
              id="currentJob"
            />
            <label htmlFor="currentJob" style={{ marginLeft: '8px', cursor: 'pointer' }}>
              I currently work here
            </label>
          </Box>
          <TextField
            fullWidth
            label="Description"
            multiline
            rows={4}
            value={newExp.description}
            onChange={(e) => setNewExp({ ...newExp, description: e.target.value })}
            margin="normal"
            placeholder="Describe your responsibilities, achievements, and technologies used..."
          />
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setExpDialogOpen(false)}>Cancel</Button>
          <Button
            onClick={addExperience}
            variant="contained"
            disabled={addingExp || !newExp.company || !newExp.position || !newExp.startDate}
            sx={{
              background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
            }}
          >
            {addingExp ? <CircularProgress size={24} /> : 'Add Experience'}
          </Button>
        </DialogActions>
      </Dialog>
    </AppShell>
  );
}