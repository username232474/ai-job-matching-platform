'use client';

import { useState, useEffect, useCallback } from 'react';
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
  CircularProgress,
  LinearProgress,
  Card,
  CardContent,
  Grid,
} from '@mui/material';
import AddIcon from '@mui/icons-material/Add';
import DeleteIcon from '@mui/icons-material/Delete';
import SaveIcon from '@mui/icons-material/Save';
import CloudUploadIcon from '@mui/icons-material/CloudUpload';
import PictureAsPdfIcon from '@mui/icons-material/PictureAsPdf';
import VerifiedIcon from '@mui/icons-material/Verified';
import EmojiEventsIcon from '@mui/icons-material/EmojiEvents';
import TrendingUpIcon from '@mui/icons-material/TrendingUp';
import SchoolIcon from '@mui/icons-material/School';
import WorkIcon from '@mui/icons-material/Work';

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

interface Education {
  id: number;
  institution: string;
  degree: string;
  field: string;
  start_date: string;
  end_date: string | null;
  current: boolean;
}

export default function ProfilePage() {
  const { user, loading: authLoading } = useAuth();
  const router = useRouter();
  const [mounted, setMounted] = useState(false);
  const [tab, setTab] = useState(0);
  const [profile, setProfile] = useState<any>({});
  const [skills, setSkills] = useState<Skill[]>([]);
  const [experiences, setExperiences] = useState<WorkExperience[]>([]);
  const [education, setEducation] = useState<Education[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [completionPercentage, setCompletionPercentage] = useState(0);
  const [hasNoExperience, setHasNoExperience] = useState(false);
  
  const [formData, setFormData] = useState({
    bio: '',
    location: '',
    githubUrl: '',
    linkedinUrl: '',
    portfolioUrl: '',
  });
  
  const [skillDialogOpen, setSkillDialogOpen] = useState(false);
  const [expDialogOpen, setExpDialogOpen] = useState(false);
  const [eduDialogOpen, setEduDialogOpen] = useState(false);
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
  const [newEdu, setNewEdu] = useState({
    institution: '',
    degree: '',
    field: '',
    startDate: '',
    endDate: '',
    current: false
  });

  useEffect(() => {
    setMounted(true);
  }, []);

  const fetchProfile = useCallback(async () => {
    try {
      const response = await fetch('/api/profile');
      const data = await response.json();
      setProfile(data.profile || {});
      setSkills(data.skills || []);
      setExperiences(data.workExperience || []);
      setEducation(data.education || []);
      
      setHasNoExperience(data.profile?.has_no_experience || false);
      
      setFormData({
        bio: data.profile?.bio || '',
        location: data.profile?.location || '',
        githubUrl: data.profile?.github_url || '',
        linkedinUrl: data.profile?.linkedin_url || '',
        portfolioUrl: data.profile?.portfolio_url || '',
      });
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
    if (user && mounted) {
      fetchProfile();
    }
  }, [user, authLoading, router, fetchProfile, mounted]);

  useEffect(() => {
    if (!mounted) return;
    
    let score = 0;
    if (formData.bio && formData.bio.length > 50) score += 10;
    else if (formData.bio) score += 5;
    if (formData.location) score += 5;
    if (formData.githubUrl || formData.linkedinUrl) score += 5;
    if (formData.portfolioUrl) score += 5;
    if (profile?.resume_url) score += 10;
    if (skills.length >= 5) score += 35;
    else if (skills.length >= 3) score += 25;
    else if (skills.length >= 1) score += 15;
    if (experiences.length > 0) {
      if (experiences.length >= 2) score += 30;
      else score += 20;
    } else if (education.length > 0) {
      if (education.length >= 2) score += 25;
      else score += 15;
    } else if (hasNoExperience) {
      score += 10;
    }
    setCompletionPercentage(Math.min(score, 100));
  }, [formData, profile, skills, experiences, education, hasNoExperience, mounted]);

  const saveBasicInfo = async () => {
    setSaving(true);
    setError('');
    setSuccess('');
    
    try {
      const response = await fetch('/api/profile', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData),
      });
      
      if (response.ok) {
        setSuccess('Profile saved successfully!');
        setTimeout(() => setSuccess(''), 3000);
        fetchProfile();
      } else {
        setError('Failed to save profile');
      }
    } catch {
      setError('Error saving profile');
    } finally {
      setSaving(false);
    }
  };

  const addEducation = async () => {
    if (!newEdu.institution || !newEdu.degree) {
      setError('Institution and degree are required');
      return;
    }
    
    setSaving(true);
    try {
      const response = await fetch('/api/education', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          institution: newEdu.institution,
          degree: newEdu.degree,
          field: newEdu.field,
          startDate: newEdu.startDate,
          endDate: newEdu.endDate,
          current: newEdu.current
        }),
      });
      
      if (response.ok) {
        setEduDialogOpen(false);
        setNewEdu({
          institution: '', degree: '', field: '',
          startDate: '', endDate: '', current: false
        });
        fetchProfile();
        setSuccess('Education added!');
        setTimeout(() => setSuccess(''), 3000);
      } else {
        const data = await response.json();
        setError(data.error || 'Failed to add education');
      }
    } catch {
      setError('Error adding education');
    } finally {
      setSaving(false);
    }
  };

  const deleteEducation = async (id: number) => {
    setSaving(true);
    try {
      const response = await fetch(`/api/education?id=${id}`, {
        method: 'DELETE',
      });
      
      if (response.ok) {
        fetchProfile();
        setSuccess('Education deleted');
        setTimeout(() => setSuccess(''), 3000);
      } else {
        setError('Failed to delete education');
      }
    } catch {
      setError('Error deleting education');
    } finally {
      setSaving(false);
    }
  };

  // Other functions (addSkill, removeSkill, addExperience, deleteExperience, etc.)
  const addSkill = async () => {
    if (!newSkill.name.trim()) {
      setError('Please enter a skill name');
      return;
    }
    
    setSaving(true);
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
        setSuccess('Skill added!');
        setTimeout(() => setSuccess(''), 3000);
      } else {
        setError('Failed to add skill');
      }
    } catch {
      setError('Error adding skill');
    } finally {
      setSaving(false);
    }
  };

  const removeSkill = async (skillId: number) => {
    setSaving(true);
    try {
      const response = await fetch(`/api/skills?skillId=${skillId}`, {
        method: 'DELETE',
      });
      
      if (response.ok) {
        fetchProfile();
        setSuccess('Skill removed');
        setTimeout(() => setSuccess(''), 3000);
      } else {
        setError('Failed to remove skill');
      }
    } catch {
      setError('Error removing skill');
    } finally {
      setSaving(false);
    }
  };

  const addExperience = async () => {
    if (!newExp.company || !newExp.position) {
      setError('Company and position are required');
      return;
    }
    
    setSaving(true);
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
        setSuccess('Experience added!');
        setTimeout(() => setSuccess(''), 3000);
      } else {
        setError('Failed to add experience');
      }
    } catch {
      setError('Error adding experience');
    } finally {
      setSaving(false);
    }
  };

  const deleteExperience = async (id: number) => {
    setSaving(true);
    try {
      const response = await fetch(`/api/experience?id=${id}`, {
        method: 'DELETE',
      });
      
      if (response.ok) {
        fetchProfile();
        setSuccess('Experience deleted');
        setTimeout(() => setSuccess(''), 3000);
      } else {
        setError('Failed to delete experience');
      }
    } catch {
      setError('Error deleting experience');
    } finally {
      setSaving(false);
    }
  };

  const handleResumeUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    if (file.type !== 'application/pdf') {
      setError('Please upload a PDF file');
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setError('File size must be less than 5MB');
      return;
    }

    setUploading(true);
    setError('');
    
    const uploadFormData = new FormData();
    uploadFormData.append('resume', file);

    try {
      const response = await fetch('/api/profile/resume', {
        method: 'POST',
        body: uploadFormData,
      });

      const data = await response.json();

      if (response.ok) {
        setSuccess('Resume uploaded successfully!');
        setProfile({ ...profile, resume_url: data.url });
        setTimeout(() => setSuccess(''), 3000);
      } else {
        setError(data.error || 'Upload failed');
      }
    } catch {
      setError('Network error. Please try again.');
    } finally {
      setUploading(false);
    }
  };

  const deleteResume = async () => {
    setSaving(true);
    try {
      const response = await fetch('/api/profile/resume', {
        method: 'DELETE',
      });
      
      if (response.ok) {
        setSuccess('Resume deleted');
        setProfile({ ...profile, resume_url: null });
        setTimeout(() => setSuccess(''), 3000);
      }
    } catch {
      setError('Error deleting resume');
    } finally {
      setSaving(false);
    }
  };

  const markNoExperience = async () => {
    setSaving(true);
    try {
      const response = await fetch('/api/profile', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...formData, hasNoExperience: true }),
      });
      
      if (response.ok) {
        setHasNoExperience(true);
        setSuccess("We'll find entry-level opportunities for you.");
        setTimeout(() => setSuccess(''), 4000);
        fetchProfile();
      }
    } catch {
      setError('Failed to update');
    } finally {
      setSaving(false);
    }
  };

  if (!mounted || loading || authLoading) {
    return (
      <Container>
        <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '60vh' }}>
          <CircularProgress />
        </Box>
      </Container>
    );
  }

  const isBeginner = experiences.length === 0 && !hasNoExperience;

  return (
    <Container maxWidth="lg">
      <Box sx={{ py: 4 }}>
        <Typography variant="h4" gutterBottom sx={{ fontWeight: 'bold' }}>
          My Profile
        </Typography>

        <Card sx={{ mb: 4, bgcolor: '#f5f5f5' }}>
          <CardContent>
            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 1 }}>
              <Typography variant="h6">
                {isBeginner ? "🎓 Getting Started" : "Profile Completion"}
              </Typography>
              <Typography variant="h5" sx={{ color: '#1976d2', fontWeight: 'bold' }}>
                {completionPercentage}%
              </Typography>
            </Box>
            <LinearProgress 
              variant="determinate" 
              value={completionPercentage} 
              sx={{ height: 8, borderRadius: 4, mb: 1 }}
              color={completionPercentage >= 70 ? "success" : "primary"}
            />
            <Typography variant="body2" sx={{ color: 'text.secondary' }}>
              {isBeginner ? (
                "🌟 New to the workforce? Don't worry! Focus on adding skills and education."
              ) : completionPercentage === 100 ? (
                "🎉 Perfect! Your profile is complete and ready for matching."
              ) : (
                `Complete your profile to get better job matches (${completionPercentage}% complete)`
              )}
            </Typography>
          </CardContent>
        </Card>

        <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap', mb: 3 }}>
          {completionPercentage === 100 && <Chip icon={<VerifiedIcon />} label="Complete Profile" color="success" />}
          {skills.length >= 5 && <Chip icon={<EmojiEventsIcon />} label="Skill Master" color="primary" />}
          {profile?.resume_url && <Chip icon={<TrendingUpIcon />} label="Ready to Apply" color="info" />}
        </Box>

        {error && <Alert severity="error" sx={{ mb: 2 }} onClose={() => setError('')}>{error}</Alert>}
        {success && <Alert severity="success" sx={{ mb: 2 }} onClose={() => setSuccess('')}>{success}</Alert>}

        <Paper sx={{ mb: 2 }}>
          <Tabs value={tab} onChange={(_event, newValue) => setTab(newValue)}>
            <Tab label="Basic Info" />
            <Tab label={`Skills (${skills.length})`} />
            <Tab label={`Experience (${experiences.length})`} />
            <Tab label={`Education (${education.length})`} />
          </Tabs>
        </Paper>

        {/* Basic Info Tab */}
        {tab === 0 && (
          <Paper sx={{ p: 3 }}>
            <Grid container spacing={3}>
              <Grid size={{ xs: 12 }}>
                <TextField fullWidth label="Full Name" value={user?.name || ''} disabled />
              </Grid>
              <Grid size={{ xs: 12 }}>
                <TextField fullWidth label="Email" value={user?.email || ''} disabled />
              </Grid>
              <Grid size={{ xs: 12 }}>
                <TextField
                  fullWidth
                  label="Bio"
                  multiline
                  rows={4}
                  value={formData.bio}
                  onChange={(e) => setFormData({ ...formData, bio: e.target.value })}
                  placeholder="Tell employers about yourself..."
                />
              </Grid>
              <Grid size={{ xs: 12 }}>
                <TextField
                  fullWidth
                  label="Location"
                  value={formData.location}
                  onChange={(e) => setFormData({ ...formData, location: e.target.value })}
                  placeholder="City, Country"
                />
              </Grid>
              
              {/* Resume Upload Section */}
              <Grid size={{ xs: 12 }}>
                <Card sx={{ bgcolor: '#fafafa' }}>
                  <CardContent>
                    <Typography variant="subtitle1" gutterBottom sx={{ fontWeight: 'bold' }}>
                      Resume / CV
                    </Typography>
                    
                    {profile?.resume_url ? (
                      <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', p: 2, bgcolor: '#f5f5f5', borderRadius: 1 }}>
                        <Box sx={{ display: 'flex', alignItems: 'center' }}>
                          <PictureAsPdfIcon sx={{ color: '#d32f2f', mr: 1 }} />
                          <Box>
                            <Typography variant="body2">Current Resume</Typography>
                            <Typography variant="caption" sx={{ color: 'text.secondary' }}>
                              Click to view or download
                            </Typography>
                          </Box>
                        </Box>
                        <Box>
                          <Button size="small" href={profile.resume_url} target="_blank" sx={{ mr: 1 }}>
                            View
                          </Button>
                          <IconButton size="small" color="error" onClick={deleteResume} disabled={saving}>
                            <DeleteIcon />
                          </IconButton>
                        </Box>
                      </Box>
                    ) : (
                      <Box
                        sx={{
                          border: '2px dashed #ccc',
                          borderRadius: 2,
                          p: 3,
                          textAlign: 'center',
                          cursor: 'pointer',
                          '&:hover': { borderColor: '#1976d2', bgcolor: '#f5f5f5' }
                        }}
                      >
                        <input
                          type="file"
                          accept=".pdf"
                          onChange={handleResumeUpload}
                          style={{ display: 'none' }}
                          id="resume-upload"
                          disabled={uploading}
                        />
                        <label htmlFor="resume-upload">
                          <Button component="span" startIcon={<CloudUploadIcon />} disabled={uploading}>
                            {uploading ? 'Uploading...' : 'Upload Resume (PDF)'}
                          </Button>
                        </label>
                        {uploading && <LinearProgress sx={{ mt: 2 }} />}
                        <Typography variant="caption" sx={{ color: 'text.secondary', display: 'block', mt: 1 }}>
                          Max file size: 5MB. PDF only.
                        </Typography>
                      </Box>
                    )}
                  </CardContent>
                </Card>
              </Grid>

              <Grid size={{ xs: 12 }}>
                <TextField
                  fullWidth
                  label="GitHub URL"
                  value={formData.githubUrl}
                  onChange={(e) => setFormData({ ...formData, githubUrl: e.target.value })}
                  placeholder="https://github.com/username"
                />
              </Grid>
              <Grid size={{ xs: 12 }}>
                <TextField
                  fullWidth
                  label="LinkedIn URL"
                  value={formData.linkedinUrl}
                  onChange={(e) => setFormData({ ...formData, linkedinUrl: e.target.value })}
                  placeholder="https://linkedin.com/in/username"
                />
              </Grid>
              <Grid size={{ xs: 12 }}>
                <TextField
                  fullWidth
                  label="Portfolio URL"
                  value={formData.portfolioUrl}
                  onChange={(e) => setFormData({ ...formData, portfolioUrl: e.target.value })}
                  placeholder="https://yourportfolio.com"
                />
              </Grid>
              <Grid size={{ xs: 12 }}>
                <Button
                  variant="contained"
                  startIcon={saving ? <CircularProgress size={20} /> : <SaveIcon />}
                  onClick={saveBasicInfo}
                  disabled={saving}
                  fullWidth
                  size="large"
                >
                  {saving ? 'Saving...' : 'Save Profile'}
                </Button>
              </Grid>
            </Grid>
          </Paper>
        )}

        {/* Skills Tab */}
        {tab === 1 && (
          <Paper sx={{ p: 3 }}>
            <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 3 }}>
              <Typography variant="h6">My Skills ({skills.length})</Typography>
              <Button variant="contained" startIcon={<AddIcon />} onClick={() => setSkillDialogOpen(true)}>
                Add Skill
              </Button>
            </Box>
            
            {skills.length === 0 ? (
              <Typography sx={{ color: 'text.secondary', textAlign: 'center', py: 4 }}>
                No skills added yet. Click "Add Skill" to get started.
              </Typography>
            ) : (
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
              </Box>
            )}
            
            <Box sx={{ mt: 3, p: 2, bgcolor: '#e3f2fd', borderRadius: 1 }}>
              <Typography variant="body2" sx={{ color: '#1976d2' }}>
                💡 Tip: Add at least 5 skills to become a "Skill Master". Expert-level skills rank higher.
              </Typography>
            </Box>
          </Paper>
        )}

        {/* Experience Tab */}
        {tab === 2 && (
          <Paper sx={{ p: 3 }}>
            <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 3 }}>
              <Typography variant="h6">Work Experience ({experiences.length})</Typography>
              {!hasNoExperience && experiences.length === 0 && (
                <Button variant="outlined" color="info" onClick={markNoExperience} disabled={saving}>
                  I Have No Work Experience
                </Button>
              )}
            </Box>
            
            {hasNoExperience ? (
              <Alert severity="info">
                You indicated you have no work experience. We'll match you with entry-level positions.
              </Alert>
            ) : experiences.length === 0 ? (
              <Box sx={{ textAlign: 'center', py: 4 }}>
                <WorkIcon sx={{ fontSize: 48, color: '#ccc', mb: 2 }} />
                <Typography sx={{ color: 'text.secondary' }}>No experience added yet</Typography>
                <Button variant="contained" startIcon={<AddIcon />} onClick={() => setExpDialogOpen(true)} sx={{ mt: 2 }}>
                  Add Experience
                </Button>
              </Box>
            ) : (
              <>
                {experiences.map((exp) => (
                  <Card key={exp.id} sx={{ mb: 2 }}>
                    <CardContent>
                      <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                        <Box>
                          <Typography variant="h6">{exp.position}</Typography>
                          <Typography variant="subtitle2" sx={{ color: 'primary.main' }}>{exp.company}</Typography>
                          <Typography variant="body2" sx={{ color: 'text.secondary' }}>
                            {exp.start_date?.split('T')[0]} - {exp.current ? 'Present' : exp.end_date?.split('T')[0]}
                          </Typography>
                          {exp.description && <Typography variant="body2" sx={{ mt: 1 }}>{exp.description}</Typography>}
                        </Box>
                        <IconButton onClick={() => deleteExperience(exp.id)} color="error">
                          <DeleteIcon />
                        </IconButton>
                      </Box>
                    </CardContent>
                  </Card>
                ))}
                <Button variant="outlined" startIcon={<AddIcon />} onClick={() => setExpDialogOpen(true)} fullWidth>
                  Add More
                </Button>
              </>
            )}
          </Paper>
        )}

        {/* Education Tab */}
        {tab === 3 && (
          <Paper sx={{ p: 3 }}>
            <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 3 }}>
              <Typography variant="h6">Education ({education.length})</Typography>
              <Button variant="contained" startIcon={<AddIcon />} onClick={() => setEduDialogOpen(true)}>
                Add Education
              </Button>
            </Box>
            
            {education.length === 0 ? (
              <Box sx={{ textAlign: 'center', py: 4 }}>
                <SchoolIcon sx={{ fontSize: 48, color: '#ccc', mb: 2 }} />
                <Typography sx={{ color: 'text.secondary' }}>No education added yet</Typography>
              </Box>
            ) : (
              education.map((edu) => (
                <Card key={edu.id} sx={{ mb: 2 }}>
                  <CardContent>
                    <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                      <Box>
                        <Typography variant="h6">{edu.degree} in {edu.field}</Typography>
                        <Typography variant="subtitle2" sx={{ color: 'primary.main' }}>{edu.institution}</Typography>
                        <Typography variant="body2" sx={{ color: 'text.secondary' }}>
                          {edu.start_date?.split('T')[0]} - {edu.current ? 'Present' : edu.end_date?.split('T')[0]}
                        </Typography>
                      </Box>
                      <IconButton onClick={() => deleteEducation(edu.id)} color="error">
                        <DeleteIcon />
                      </IconButton>
                    </Box>
                  </CardContent>
                </Card>
              ))
            )}
          </Paper>
        )}
      </Box>

      {/* Add Skill Dialog */}
      <Dialog open={skillDialogOpen} onClose={() => setSkillDialogOpen(false)} maxWidth="sm" fullWidth>
        <DialogTitle>Add New Skill</DialogTitle>
        <DialogContent>
          <TextField
            fullWidth
            label="Skill Name"
            value={newSkill.name}
            onChange={(e) => setNewSkill({ ...newSkill, name: e.target.value })}
            margin="normal"
            autoFocus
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
            onChange={(e) => setNewSkill({ ...newSkill, years: parseInt(e.target.value) || 0 })}
            margin="normal"
            slotProps={{ input: { inputProps: { min: 0, max: 50 } } }}
          />
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setSkillDialogOpen(false)}>Cancel</Button>
          <Button onClick={addSkill} variant="contained">Add</Button>
        </DialogActions>
      </Dialog>

      {/* Add Experience Dialog */}
      <Dialog open={expDialogOpen} onClose={() => setExpDialogOpen(false)} maxWidth="sm" fullWidth>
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
            slotProps={{ htmlInput: { shrink: true } }}
          />
          <TextField
            fullWidth
            label="End Date"
            type="date"
            value={newExp.endDate}
            onChange={(e) => setNewExp({ ...newExp, endDate: e.target.value })}
            margin="normal"
            slotProps={{ htmlInput: { shrink: true } }}
            disabled={newExp.current}
          />
          <Box sx={{ display: 'flex', alignItems: 'center', mt: 2 }}>
            <input
              type="checkbox"
              checked={newExp.current}
              onChange={(e) => setNewExp({ ...newExp, current: e.target.checked, endDate: '' })}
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
          <Button onClick={addExperience} variant="contained">Save</Button>
        </DialogActions>
      </Dialog>

      {/* Add Education Dialog */}
      <Dialog open={eduDialogOpen} onClose={() => setEduDialogOpen(false)} maxWidth="sm" fullWidth>
        <DialogTitle>Add Education</DialogTitle>
        <DialogContent>
          <TextField
            fullWidth
            label="Institution"
            value={newEdu.institution}
            onChange={(e) => setNewEdu({ ...newEdu, institution: e.target.value })}
            margin="normal"
            required
            placeholder="e.g., Addis Ababa University, Coursera"
          />
          <TextField
            fullWidth
            label="Degree / Certificate"
            value={newEdu.degree}
            onChange={(e) => setNewEdu({ ...newEdu, degree: e.target.value })}
            margin="normal"
            required
            placeholder="e.g., Bachelor's in CS, Web Development Certificate"
          />
          <TextField
            fullWidth
            label="Field of Study"
            value={newEdu.field}
            onChange={(e) => setNewEdu({ ...newEdu, field: e.target.value })}
            margin="normal"
            placeholder="e.g., Computer Science, Business"
          />
          <Grid container spacing={2}>
            <Grid size={{ xs: 6 }}>
              <TextField
                fullWidth
                label="Start Date"
                type="date"
                value={newEdu.startDate}
                onChange={(e) => setNewEdu({ ...newEdu, startDate: e.target.value })}
                margin="normal"
                slotProps={{ htmlInput: { shrink: true } }}
              />
            </Grid>
            <Grid size={{ xs: 6 }}>
              <TextField
                fullWidth
                label="End Date"
                type="date"
                value={newEdu.endDate}
                onChange={(e) => setNewEdu({ ...newEdu, endDate: e.target.value })}
                margin="normal"
                slotProps={{ htmlInput: { shrink: true } }}
                disabled={newEdu.current}
              />
            </Grid>
          </Grid>
          <Box sx={{ display: 'flex', alignItems: 'center', mt: 2 }}>
            <input
              type="checkbox"
              checked={newEdu.current}
              onChange={(e) => setNewEdu({ ...newEdu, current: e.target.checked, endDate: '' })}
            />
            <Typography sx={{ ml: 1 }}>Currently studying here</Typography>
          </Box>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setEduDialogOpen(false)}>Cancel</Button>
          <Button onClick={addEducation} variant="contained">Save</Button>
        </DialogActions>
      </Dialog>
    </Container>
  );
}
