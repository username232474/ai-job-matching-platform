'use client';

import { useState, useEffect } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { useRouter } from 'next/navigation';
import {
  Container,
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

  async function fetchProfile() {
    try {
      const response = await fetch('/api/profile');
      const data = await response.json();
      setProfile(data.profile);
      setSkills(data.skills || []);
      setExperiences(data.workExperience || []);
    } catch {
      setError('Failed to load profile');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (!authLoading && !user) {
      router.push('/login');
    }
    if (user) {
      fetchProfile();
    }
  }, [user, authLoading, router]);

  const updateProfile = async (field: string, value: any) => {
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
  };

  const addSkill = async () => {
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
  };

  const removeSkill = async (skillId: number) => {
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
  };

  const addExperience = async () => {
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
  };

  if (loading || authLoading) {
    return <Typography sx={{ mt: 4, textAlign: 'center' }}>Loading...</Typography>;
  }

  return (
    <Container maxWidth="lg">
      <Box sx={{ mt: 4, mb: 4 }}>
        <Typography variant="h4" gutterBottom>
          My Profile
        </Typography>

        {error && <Alert severity="error" sx={{ mb: 2 }} onClose={() => setError('')}>{error}</Alert>}
        {success && <Alert severity="success" sx={{ mb: 2 }} onClose={() => setSuccess('')}>{success}</Alert>}

        <Paper sx={{ width: '100%', mb: 2 }}>
          <Tabs value={tab} onChange={(_, v) => setTab(v)}>
            <Tab label="Basic Info" />
            <Tab label="Skills" />
            <Tab label="Work Experience" />
          </Tabs>
        </Paper>

        {tab === 0 && (
          <Paper sx={{ p: 3 }}>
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
                  />
                </Grid>
                <Grid size={{ xs: 12, sm: 6 }}>
                  <TextField
                    fullWidth
                    label="Email"
                    value={user?.email || ''}
                    disabled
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
                  />
                </Grid>
                <Grid size={{ xs: 12, sm: 6 }}>
                  <TextField
                    fullWidth
                    label="Location"
                    value={profile.location || ''}
                    onChange={(e) => updateProfile('location', e.target.value)}
                  />
                </Grid>
                <Grid size={{ xs: 12, sm: 6 }}>
                  <TextField
                    fullWidth
                    label="Phone"
                    value={profile.phone || ''}
                    onChange={(e) => updateProfile('phone', e.target.value)}
                  />
                </Grid>
                <Grid size={{ xs: 12, sm: 6 }}>
                  <TextField
                    fullWidth
                    label="Personal Website / Portfolio"
                    value={profile.website || ''}
                    onChange={(e) => updateProfile('website', e.target.value)}
                  />
                </Grid>
                <Grid size={{ xs: 12, sm: 6 }}>
                  <TextField
                    fullWidth
                    label="Resume PDF URL"
                    value={profile.resumeUrl || ''}
                    onChange={(e) => updateProfile('resumeUrl', e.target.value)}
                    placeholder="e.g. /uploads/resumes/... or external link"
                  />
                </Grid>
                <Grid size={{ xs: 12, sm: 6 }} sx={{ display: 'flex', alignItems: 'center' }}>
                  <Button
                    variant="outlined"
                    color="secondary"
                    startIcon={<AutoAwesomeIcon />}
                    onClick={() => router.push('/profile/resume-report')}
                    fullWidth
                    sx={{ height: 56, borderWidth: 2, '&:hover': { borderWidth: 2 } }}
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
                  />
                </Grid>
                <Grid size={{ xs: 12, sm: 6 }}>
                  <TextField
                    fullWidth
                    label="LinkedIn URL"
                    value={profile.linkedinUrl || profile.linkedin_url || ''}
                    onChange={(e) => updateProfile('linkedinUrl', e.target.value)}
                  />
                </Grid>

                <Grid size={{ xs: 12 }}>
                  <Divider sx={{ my: 1 }}><Chip label="Job Preferences" size="small" /></Divider>
                </Grid>

                <Grid size={{ xs: 6, sm: 3 }}>
                  <TextField
                    fullWidth
                    type="number"
                    label="Min Salary (ETB)"
                    value={profile.salaryMin ?? ''}
                    onChange={(e) => updateProfile('salaryMin', e.target.value ? parseFloat(e.target.value) : null)}
                  />
                </Grid>
                <Grid size={{ xs: 6, sm: 3 }}>
                  <TextField
                    fullWidth
                    type="number"
                    label="Max Salary (ETB)"
                    value={profile.salaryMax ?? ''}
                    onChange={(e) => updateProfile('salaryMax', e.target.value ? parseFloat(e.target.value) : null)}
                  />
                </Grid>
                <Grid size={{ xs: 12, sm: 3 }}>
                  <TextField
                    fullWidth
                    select
                    label="Job Type"
                    value={profile.jobType || ''}
                    onChange={(e) => updateProfile('jobType', e.target.value)}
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
                  />
                </Grid>
                <Grid size={{ xs: 12, sm: 6 }}>
                  <TextField
                    fullWidth
                    label="Company Size"
                    placeholder="e.g. 1-10, 11-50, 51-200, 201+"
                    value={profile.companySize || ''}
                    onChange={(e) => updateProfile('companySize', e.target.value)}
                  />
                </Grid>
                <Grid size={{ xs: 12, sm: 6 }}>
                  <TextField
                    fullWidth
                    label="Industry"
                    value={profile.industry || ''}
                    onChange={(e) => updateProfile('industry', e.target.value)}
                  />
                </Grid>
                <Grid size={{ xs: 12 }}>
                  <TextField
                    fullWidth
                    label="Website URL"
                    value={profile.website || ''}
                    onChange={(e) => updateProfile('website', e.target.value)}
                  />
                </Grid>
                <Grid size={{ xs: 12 }}>
                  <TextField
                    fullWidth
                    label="Logo URL"
                    value={profile.logo || ''}
                    onChange={(e) => updateProfile('logo', e.target.value)}
                  />
                </Grid>
                <Grid size={{ xs: 12 }}>
                  <TextField
                    fullWidth
                    label="Location"
                    value={profile.location || ''}
                    onChange={(e) => updateProfile('location', e.target.value)}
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
                  />
                </Grid>
              </Grid>
            )}
          </Paper>
        )}

        {tab === 1 && (
          <Paper sx={{ p: 3 }}>
            <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 2 }}>
              <Typography variant="h6">My Skills</Typography>
              <Button
                variant="contained"
                startIcon={<AddIcon />}
                onClick={() => setSkillDialogOpen(true)}
              >
                Add Skill
              </Button>
            </Box>
            <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1 }}>
              {skills.map((skill) => (
                <Chip
                  key={skill.id}
                  label={`${skill.name} (${skill.proficiency})`}
                  onDelete={() => removeSkill(skill.id)}
                  deleteIcon={<DeleteIcon />}
                  color="primary"
                  variant="outlined"
                />
              ))}
              {skills.length === 0 && (
                <Typography color="textSecondary">No skills added yet</Typography>
              )}
            </Box>
          </Paper>
        )}

        {tab === 2 && (
          <Paper sx={{ p: 3 }}>
            <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 2 }}>
              <Typography variant="h6">Work Experience</Typography>
              <Button
                variant="contained"
                startIcon={<AddIcon />}
                onClick={() => setExpDialogOpen(true)}
              >
                Add Experience
              </Button>
            </Box>
            {experiences.map((exp) => (
              <Paper key={exp.id} sx={{ p: 2, mb: 2, bgcolor: '#f5f5f5' }}>
                <Typography variant="h6">{exp.position}</Typography>
                <Typography sx={{ color: 'primary.main' }}>{exp.company}</Typography>
                <Typography variant="body2" sx={{ color: 'text.secondary' }}>
                  {exp.start_date?.split('T')[0]} - {exp.current ? 'Present' : exp.end_date?.split('T')[0]}
                </Typography>
                <Typography variant="body2" sx={{ mt: 1 }}>{exp.description}</Typography>
              </Paper>
            ))}
            {experiences.length === 0 && (
              <Typography color="textSecondary">No work experience added yet</Typography>
            )}
          </Paper>
        )}
      </Box>

      {/* Add Skill Dialog */}
      <Dialog open={skillDialogOpen} onClose={() => setSkillDialogOpen(false)}>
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
          <Button onClick={() => setSkillDialogOpen(false)}>Cancel</Button>
          <Button onClick={addSkill} variant="contained">Add</Button>
        </DialogActions>
      </Dialog>

      {/* Add Experience Dialog */}
      <Dialog open={expDialogOpen} onClose={() => setExpDialogOpen(false)} maxWidth="md" fullWidth>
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
          <Box sx={{ display: 'flex', alignItems: 'center', mt: 1 }}>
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
          <Button onClick={() => setExpDialogOpen(false)}>Cancel</Button>
          <Button onClick={addExperience} variant="contained">Add</Button>
        </DialogActions>
      </Dialog>
    </Container>
  );
}
