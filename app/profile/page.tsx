'use client';

import { useState, useEffect, useCallback, useMemo } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { useRouter } from 'next/navigation';
import {
  Box,
  Typography,
  TextField,
  Button,
  Paper,
  Chip,
  IconButton,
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
} from '@mui/material';
import AddIcon from '@mui/icons-material/Add';
import DeleteIcon from '@mui/icons-material/Delete';
import AutoAwesomeIcon from '@mui/icons-material/AutoAwesome';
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

  // Employer profile fields (when user is employer)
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
  const [profile, setProfile] = useState<ProfileData>({});
  const [skills, setSkills] = useState<Skill[]>([]);
  const [experiences, setExperiences] = useState<WorkExperience[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  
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
    description: ''
  });

  const fetchProfile = useCallback(async () => {
    try {
      const response = await fetch('/api/profile');
      const data = await response.json();
      setProfile(data.profile ?? {});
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
      fetchProfile();
    }
  }, [user, authLoading, router, fetchProfile]);

  const updateProfile = useCallback(async (field: string, value: any) => {
    try {
      const response = await fetch('/api/profile', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...profile, [field]: value }),
      });
      if (response.ok) {
        setSuccess('Profile updated');
        setTimeout(() => setSuccess(''), 3000);
        fetchProfile();
      }
    } catch {
      setError('Update failed');
    }
  }, [profile, fetchProfile]);

  const addSkill = useCallback(async () => {
    try {
      const response = await fetch('/api/skills', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          skillName: newSkill.name,
          proficiency: newSkill.proficiency,
          yearsOfExperience: newSkill.years
        }),
      });
      if (response.ok) {
        setSkillDialogOpen(false);
        setNewSkill({ name: '', proficiency: 'beginner', years: 0 });
        fetchProfile();
        setSuccess('Skill added');
        setTimeout(() => setSuccess(''), 3000);
      }
    } catch {
      setError('Failed to add skill');
    }
  }, [newSkill, fetchProfile]);

  const removeSkill = useCallback(async (skillId: number) => {
    try {
      const response = await fetch(`/api/skills?skillId=${skillId}`, {
        method: 'DELETE',
      });
      if (response.ok) {
        fetchProfile();
        setSuccess('Skill removed');
        setTimeout(() => setSuccess(''), 3000);
      }
    } catch {
      setError('Failed to remove skill');
    }
  }, [fetchProfile]);

  const addExperience = useCallback(async () => {
    try {
      const response = await fetch('/api/experience', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newExp),
      });
      if (response.ok) {
        setExpDialogOpen(false);
        setNewExp({
          company: '', position: '', location: '',
          startDate: '', endDate: '', current: false, description: ''
        });
        fetchProfile();
        setSuccess('Experience added');
        setTimeout(() => setSuccess(''), 3000);
      }
    } catch {
      setError('Failed to add experience');
    }
  }, [newExp, fetchProfile]);

  const handleViewResumeDashboard = useCallback(() => {
    router.push('/profile/resume-report');
  }, [router]);

  const handleOpenSkillDialog = useCallback(() => {
    setSkillDialogOpen(true);
  }, []);

  const handleCloseSkillDialog = useCallback(() => {
    setSkillDialogOpen(false);
  }, []);

  const handleOpenExpDialog = useCallback(() => {
    setExpDialogOpen(true);
  }, []);

  const handleCloseExpDialog = useCallback(() => {
    setExpDialogOpen(false);
  }, []);

  const memoizedSkillChips = useMemo(() => {
    return skills.map((skill) => (
      <Chip
        key={skill.id}
        label={`${skill.name} (${skill.proficiency})`}
        onDelete={() => removeSkill(skill.id)}
        deleteIcon={<DeleteIcon />}
        color="primary"
        variant="outlined"
        sx={{ borderRadius: 2, fontSize: '0.9rem', py: 1 }}
      />
    ));
  }, [skills, removeSkill]);

  const memoizedExperienceCards = useMemo(() => {
    return experiences.map((exp) => (
      <Paper key={exp.id} sx={{ p: 4, mb: 3, borderRadius: 2, bgcolor: '#f8fafc', boxShadow: 1 }}>
        <Typography variant="h6" sx={{ fontWeight: 700, color: '#1e293b', mb: 1 }}>{exp.position}</Typography>
        <Typography sx={{ color: '#667eea', fontWeight: 600, mb: 1 }}>{exp.company}</Typography>
        <Typography variant="body2" sx={{ color: '#64748b', mb: 2 }}>
          {exp.start_date?.split('T')[0]} - {exp.current ? 'Present' : exp.end_date?.split('T')[0]}
        </Typography>
        <Typography variant="body2" sx={{ color: '#475569', lineHeight: 1.6 }}>{exp.description}</Typography>
      </Paper>
    ));
  }, [experiences]);

  if (loading || authLoading) {
    return (
      <AppShell maxWidth="lg">
        <Typography sx={{ mt: 4, textAlign: 'center' }}>Loading...</Typography>
      </AppShell>
    );
  }

  return (
    <AppShell maxWidth="lg">
      <Box sx={{ mb: 6 }}>
        <Typography variant="h4" sx={{ fontWeight: 800, color: '#1e293b', mb: 1 }}>
          My Profile
        </Typography>
        <Typography variant="body1" color="text.secondary">
          Manage your profile information and preferences
        </Typography>
      </Box>

      {error && <Alert severity="error" sx={{ mb: 3, borderRadius: 2 }} onClose={() => setError('')}>{error}</Alert>}
      {success && <Alert severity="success" sx={{ mb: 3, borderRadius: 2 }} onClose={() => setSuccess('')}>{success}</Alert>}

      <Paper sx={{ width: '100%', mb: 4, borderRadius: 3, boxShadow: 3 }}>
        <Tabs
          value={tab}
          onChange={(_, v) => setTab(v)}
          sx={{
            '& .MuiTab-root': {
              fontWeight: 600,
              textTransform: 'none',
            },
          }}
        >
          <Tab label="Basic Info" />
          <Tab label="Skills" />
          <Tab label="Work Experience" />
        </Tabs>
      </Paper>

      <Box>
        {tab === 0 && (
          <Paper sx={{ p: 5, borderRadius: 3, boxShadow: 3 }}>
            {user?.role === 'job_seeker' ? (
              <Grid container spacing={3}>
                {profile.profileComplete != null && (
                  <Grid size={{ xs: 12 }}>
                    <Typography variant="subtitle2" color="text.secondary" gutterBottom>
                      Profile Completeness: {profile.profileComplete}%
                    </Typography>
                    <LinearProgress
                      variant="determinate"
                      value={profile.profileComplete}
                      sx={{ height: 8, borderRadius: 4 }}
                    />
                  </Grid>
                )}
                
                <Grid size={{ xs: 12 }}>
                  <FormControlLabel
                    control={
                      <Switch
                        checked={profile.isAnonymous === true}
                        onChange={(e) => updateProfile('isAnonymous', e.target.checked)}
                      />
                    }
                    label="Anonymous Profile Mode (Hides your identity from employers until you apply)"
                  />
                </Grid>

                <Grid size={{ xs: 12, sm: 6 }}>
                  <TextField
                    fullWidth
                    label="Full Name"
                    value={user?.name || ''}
                    disabled
                    slotProps={{ input: { sx: { borderRadius: 2 } } }}
                  />
                </Grid>
                <Grid size={{ xs: 12, sm: 6 }}>
                  <TextField
                    fullWidth
                    label="Email"
                    value={user?.email || ''}
                    disabled
                    slotProps={{ input: { sx: { borderRadius: 2 } } }}
                  />
                </Grid>
                <Grid size={{ xs: 12 }}>
                  <TextField
                    fullWidth
                    label="Bio"
                    multiline
                    rows={3}
                    value={profile.bio || ''}
                    onChange={(e) => updateProfile('bio', e.target.value)}
                    slotProps={{ input: { sx: { borderRadius: 2 } } }}
                  />
                </Grid>
                <Grid size={{ xs: 12, sm: 6 }}>
                  <TextField
                    fullWidth
                    label="Location"
                    value={profile.location || ''}
                    onChange={(e) => updateProfile('location', e.target.value)}
                    slotProps={{ input: { sx: { borderRadius: 2 } } }}
                  />
                </Grid>
                <Grid size={{ xs: 12, sm: 6 }}>
                  <TextField
                    fullWidth
                    label="Phone"
                    value={profile.phone || ''}
                    onChange={(e) => updateProfile('phone', e.target.value)}
                    slotProps={{ input: { sx: { borderRadius: 2 } } }}
                  />
                </Grid>
                <Grid size={{ xs: 12, sm: 6 }}>
                  <TextField
                    fullWidth
                    label="Personal Website / Portfolio"
                    value={profile.website || ''}
                    onChange={(e) => updateProfile('website', e.target.value)}
                    slotProps={{ input: { sx: { borderRadius: 2 } } }}
                  />
                </Grid>
                <Grid size={{ xs: 12 }}>
                  <ResumeUpload
                    currentResumeUrl={profile.resumeUrl || profile.resume_url || null}
                    onUploadComplete={(url) => updateProfile('resumeUrl', url)}
                    onDelete={() => updateProfile('resumeUrl', '')}
                  />
                </Grid>
                <Grid size={{ xs: 12, sm: 6 }}>
                  <TextField
                    fullWidth
                    label="Resume PDF URL"
                    value={profile.resumeUrl || profile.resume_url || ''}
                    onChange={(e) => updateProfile('resumeUrl', e.target.value)}
                    placeholder="e.g. /uploads/resumes/... or external link"
                    slotProps={{ input: { sx: { borderRadius: 2 } } }}
                  />
                </Grid>
                <Grid size={{ xs: 12, sm: 6 }} sx={{ display: 'flex', alignItems: 'center' }}>
                  <Button
                    variant="outlined"
                    color="secondary"
                    startIcon={<AutoAwesomeIcon />}
                    onClick={handleViewResumeDashboard}
                    fullWidth
                    sx={{
                      height: 56,
                      borderWidth: 2,
                      '&:hover': { borderWidth: 2 },
                      borderRadius: 2,
                      borderColor: '#667eea',
                      color: '#667eea',
                    }}
                  >
                    View AI Resume Dashboard
                  </Button>
                </Grid>
                <Grid size={{ xs: 12, sm: 6 }}>
                  <TextField
                    fullWidth
                    label="GitHub URL"
                    value={profile.githubUrl || profile.github_url || ''}
                    onChange={(e) => updateProfile('githubUrl', e.target.value)}
                    slotProps={{ input: { sx: { borderRadius: 2 } } }}
                  />
                </Grid>
                <Grid size={{ xs: 12, sm: 6 }}>
                  <TextField
                    fullWidth
                    label="LinkedIn URL"
                    value={profile.linkedinUrl || profile.linkedin_url || ''}
                    onChange={(e) => updateProfile('linkedinUrl', e.target.value)}
                    slotProps={{ input: { sx: { borderRadius: 2 } } }}
                  />
                </Grid>

                <Grid size={{ xs: 12 }}>
                  <Divider sx={{ my: 3 }}><Chip label="Job Preferences" size="small" sx={{ borderRadius: 2 }} /></Divider>
                </Grid>

                <Grid size={{ xs: 6, sm: 3 }}>
                  <TextField
                    fullWidth
                    type="number"
                    label="Min Salary (ETB)"
                    value={profile.salaryMin ?? ''}
                    onChange={(e) => updateProfile('salaryMin', e.target.value ? parseFloat(e.target.value) : null)}
                    slotProps={{ input: { sx: { borderRadius: 2 } } }}
                  />
                </Grid>
                <Grid size={{ xs: 6, sm: 3 }}>
                  <TextField
                    fullWidth
                    type="number"
                    label="Max Salary (ETB)"
                    value={profile.salaryMax ?? ''}
                    onChange={(e) => updateProfile('salaryMax', e.target.value ? parseFloat(e.target.value) : null)}
                    slotProps={{ input: { sx: { borderRadius: 2 } } }}
                  />
                </Grid>
                <Grid size={{ xs: 12, sm: 3 }}>
                  <TextField
                    fullWidth
                    select
                    label="Job Type"
                    value={profile.jobType || ''}
                    onChange={(e) => updateProfile('jobType', e.target.value)}
                    sx={{ '& .MuiOutlinedInput-root': { borderRadius: 2 } }}
                  >
                    <MenuItem value="">None</MenuItem>
                    <MenuItem value="full-time">Full-time</MenuItem>
                    <MenuItem value="part-time">Part-time</MenuItem>
                    <MenuItem value="contract">Contract</MenuItem>
                    <MenuItem value="remote">Remote</MenuItem>
                  </TextField>
                </Grid>
                <Grid size={{ xs: 12, sm: 3 }}>
                  <TextField
                    fullWidth
                    select
                    label="Work Mode"
                    value={profile.workMode || ''}
                    onChange={(e) => updateProfile('workMode', e.target.value)}
                    sx={{ '& .MuiOutlinedInput-root': { borderRadius: 2 } }}
                  >
                    <MenuItem value="">None</MenuItem>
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
                    value={profile.experienceLevel || ''}
                    onChange={(e) => updateProfile('experienceLevel', e.target.value)}
                    sx={{ '& .MuiOutlinedInput-root': { borderRadius: 2 } }}
                  >
                    <MenuItem value="">None</MenuItem>
                    <MenuItem value="entry">Entry Level</MenuItem>
                    <MenuItem value="mid">Mid Level</MenuItem>
                    <MenuItem value="senior">Senior Level</MenuItem>
                    <MenuItem value="lead">Lead / Executive</MenuItem>
                  </TextField>
                </Grid>
              </Grid>
            ) : (
              <Grid container spacing={3}>
                <Grid size={{ xs: 12 }}>
                  <TextField
                    fullWidth
                    label="Company Name"
                    value={profile.companyName || ''}
                    onChange={(e) => updateProfile('companyName', e.target.value)}
                    slotProps={{ input: { sx: { borderRadius: 2 } } }}
                  />
                </Grid>
                <Grid size={{ xs: 12, sm: 6 }}>
                  <TextField
                    fullWidth
                    label="Company Size"
                    placeholder="e.g. 1-10, 11-50, 51-200, 201+"
                    value={profile.companySize || ''}
                    onChange={(e) => updateProfile('companySize', e.target.value)}
                    slotProps={{ input: { sx: { borderRadius: 2 } } }}
                  />
                </Grid>
                <Grid size={{ xs: 12, sm: 6 }}>
                  <TextField
                    fullWidth
                    label="Industry"
                    value={profile.industry || ''}
                    onChange={(e) => updateProfile('industry', e.target.value)}
                    slotProps={{ input: { sx: { borderRadius: 2 } } }}
                  />
                </Grid>
                <Grid size={{ xs: 12 }}>
                  <TextField
                    fullWidth
                    label="Website URL"
                    value={profile.website || ''}
                    onChange={(e) => updateProfile('website', e.target.value)}
                    slotProps={{ input: { sx: { borderRadius: 2 } } }}
                  />
                </Grid>
                <Grid size={{ xs: 12 }}>
                  <TextField
                    fullWidth
                    label="Logo URL"
                    value={profile.logo || ''}
                    onChange={(e) => updateProfile('logo', e.target.value)}
                    slotProps={{ input: { sx: { borderRadius: 2 } } }}
                  />
                </Grid>
                <Grid size={{ xs: 12 }}>
                  <TextField
                    fullWidth
                    label="Location"
                    value={profile.location || ''}
                    onChange={(e) => updateProfile('location', e.target.value)}
                    slotProps={{ input: { sx: { borderRadius: 2 } } }}
                  />
                </Grid>
                <Grid size={{ xs: 12 }}>
                  <TextField
                    fullWidth
                    label="Company Description"
                    multiline
                    rows={4}
                    value={profile.description || ''}
                    onChange={(e) => updateProfile('description', e.target.value)}
                    slotProps={{ input: { sx: { borderRadius: 2 } } }}
                  />
                </Grid>
              </Grid>
            )}
          </Paper>
        )}

        {tab === 1 && (
          <Paper sx={{ p: 5, borderRadius: 3, boxShadow: 3 }}>
            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 4 }}>
              <Typography variant="h6" sx={{ fontWeight: 700, color: '#1e293b' }}>My Skills</Typography>
              <Button
                variant="contained"
                startIcon={<AddIcon />}
                onClick={handleOpenSkillDialog}
                sx={{
                  py: 1.5,
                  px: 3,
                  borderRadius: 2,
                  background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
                  '&:hover': {
                    background: 'linear-gradient(135deg, #5568d3 0%, #653a8a 100%)',
                  },
                }}
              >
                Add Skill
              </Button>
            </Box>
            <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 2 }}>
              {memoizedSkillChips}
              {skills.length === 0 && (
                <Typography color="textSecondary" sx={{ py: 4, width: '100%', textAlign: 'center' }}>
                  No skills added yet
                </Typography>
              )}
            </Box>
          </Paper>
        )}

        {tab === 2 && (
          <Paper sx={{ p: 5, borderRadius: 3, boxShadow: 3 }}>
            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 4 }}>
              <Typography variant="h6" sx={{ fontWeight: 700, color: '#1e293b' }}>Work Experience</Typography>
              <Button
                variant="contained"
                startIcon={<AddIcon />}
                onClick={handleOpenExpDialog}
                sx={{
                  py: 1.5,
                  px: 3,
                  borderRadius: 2,
                  background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
                  '&:hover': {
                    background: 'linear-gradient(135deg, #5568d3 0%, #653a8a 100%)',
                  },
                }}
              >
                Add Experience
              </Button>
            </Box>
            {memoizedExperienceCards}
            {experiences.length === 0 && (
              <Typography color="textSecondary" sx={{ py: 4, width: '100%', textAlign: 'center' }}>
                No work experience added yet
              </Typography>
            )}
          </Paper>
        )}
      </Box>

      {/* Add Skill Dialog */}
      <Dialog open={skillDialogOpen} onClose={handleCloseSkillDialog}>
        <DialogTitle>Add Skill</DialogTitle>
        <DialogContent>
          <TextField
            fullWidth
            label="Skill Name"
            value={newSkill.name}
            onChange={(e) => setNewSkill({ ...newSkill, name: e.target.value })}
            margin="normal"
          />
          <TextField
            fullWidth
            select
            label="Proficiency"
            value={newSkill.proficiency}
            onChange={(e) => setNewSkill({ ...newSkill, proficiency: e.target.value })}
            margin="normal"
            slotProps={{ select: { native: true } }}
          >
            <option value="beginner">Beginner</option>
            <option value="intermediate">Intermediate</option>
            <option value="expert">Expert</option>
          </TextField>
          <TextField
            fullWidth
            label="Years of Experience"
            type="number"
            value={newSkill.years}
            onChange={(e) => setNewSkill({ ...newSkill, years: parseInt(e.target.value) })}
            margin="normal"
          />
        </DialogContent>
        <DialogActions>
          <Button onClick={handleCloseSkillDialog}>Cancel</Button>
          <Button onClick={addSkill} variant="contained">Add</Button>
        </DialogActions>
      </Dialog>

      {/* Add Experience Dialog */}
      <Dialog open={expDialogOpen} onClose={handleCloseExpDialog} maxWidth="md" fullWidth>
        <DialogTitle>Add Work Experience</DialogTitle>
        <DialogContent>
          <TextField
            fullWidth
            label="Company"
            value={newExp.company}
            onChange={(e) => setNewExp({ ...newExp, company: e.target.value })}
            margin="normal"
          />
          <TextField
            fullWidth
            label="Position"
            value={newExp.position}
            onChange={(e) => setNewExp({ ...newExp, position: e.target.value })}
            margin="normal"
          />
          <TextField
            fullWidth
            label="Location"
            value={newExp.location}
            onChange={(e) => setNewExp({ ...newExp, location: e.target.value })}
            margin="normal"
          />
          <TextField
            fullWidth
            label="Start Date"
            type="date"
            value={newExp.startDate}
            onChange={(e) => setNewExp({ ...newExp, startDate: e.target.value })}
            margin="normal"
            slotProps={{ inputLabel: { shrink: true } }}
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
          <Box sx={{ display: 'flex', alignItems: 'center', mt: 2 }}>
            <input
              type="checkbox"
              checked={newExp.current}
              onChange={(e) => setNewExp({ ...newExp, current: e.target.checked })}
            />
            <Typography sx={{ ml: 1 }}>I currently work here</Typography>
          </Box>
          <TextField
            fullWidth
            label="Description"
            multiline
            rows={3}
            value={newExp.description}
            onChange={(e) => setNewExp({ ...newExp, description: e.target.value })}
            margin="normal"
          />
        </DialogContent>
        <DialogActions>
          <Button onClick={handleCloseExpDialog}>Cancel</Button>
          <Button onClick={addExperience} variant="contained">Add</Button>
        </DialogActions>
      </Dialog>
    </AppShell>
  );
}
