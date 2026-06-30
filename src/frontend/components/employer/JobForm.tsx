'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/contexts/AuthContext';
import {
  Box,
  TextField,
  Button,
  Grid,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Chip,
  Alert,
  CircularProgress,
  Typography,
} from '@mui/material';
import AddIcon from '@mui/icons-material/Add';
import DeleteIcon from '@mui/icons-material/Delete';

export default function JobForm() {
  const router = useRouter();
  const { user } = useAuth();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [skillInput, setSkillInput] = useState('');
  const [skills, setSkills] = useState<{ name: string; importance: string }[]>([]);
  
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    companyName: '',
    location: '',
    salaryMin: '',
    salaryMax: '',
    jobType: '',
    experienceLevel: '',
    category: '',
  });

  // Pre-fill company name from employer profile
  useEffect(() => {
    fetch('/api/profile', { credentials: 'include' })
      .then(r => r.json())
      .then(d => {
        const company = d.profile?.companyName || '';
        setFormData(prev => ({ ...prev, companyName: company }));
      })
      .catch(() => {});
  }, []);

  // Load AI generated data if available
  useEffect(() => {
    const saved = sessionStorage.getItem('aiGeneratedJob');
    if (saved) {
      const aiData = JSON.parse(saved);
      setFormData(prev => ({ ...prev, description: aiData.description }));
      setSkills(aiData.suggestedSkills.map((s: string) => ({ name: s, importance: 'must-have' })));
      sessionStorage.removeItem('aiGeneratedJob');
    }
  }, []);

  const addSkill = () => {
    if (!skillInput.trim()) return;
    setSkills([...skills, { name: skillInput.trim(), importance: 'must-have' }]);
    setSkillInput('');
  };

  const removeSkill = (index: number) => {
    setSkills(skills.filter((_, i) => i !== index));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.companyName.trim()) {
      setError('Company name is required. Please update it in your profile first.');
      return;
    }
    setLoading(true);
    setError('');
    setSuccess('');
    
    try {
      const response = await fetch('/api/jobs', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ ...formData, skills }),
      });
      
      if (response.ok) {
        setSuccess('Job posted successfully!');
        const redirectTo = user?.role === 'admin' ? '/admin/jobs' : '/employer/jobs';
        setTimeout(() => router.push(redirectTo), 1500);
      } else {
        const data = await response.json();
        setError(data.error || 'Failed to post job');
      }
    } catch {
      setError('Error posting job');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Box component="form" onSubmit={handleSubmit}>
      {error && <Alert severity="error" sx={{ mb: 2 }} onClose={() => setError('')}>{error}</Alert>}
      {success && <Alert severity="success" sx={{ mb: 2 }} onClose={() => setSuccess('')}>{success}</Alert>}
      
      <Grid container spacing={3}>
        <Grid size={{ xs: 12, md: 6 }}>
          <TextField
            fullWidth
            label="Job Title *"
            value={formData.title}
            onChange={(e) => setFormData({ ...formData, title: e.target.value })}
            required
          />
        </Grid>
        <Grid size={{ xs: 12, md: 6 }}>
          <TextField
            fullWidth
            label="Company Name *"
            value={formData.companyName}
            onChange={(e) => setFormData({ ...formData, companyName: e.target.value })}
            required
            placeholder="Your company name"
            helperText="Pre-filled from your profile. Update your profile to change the default."
          />
        </Grid>
        <Grid size={{ xs: 12 }}>
          <TextField
            fullWidth
            label="Job Description *"
            multiline
            rows={6}
            value={formData.description}
            onChange={(e) => setFormData({ ...formData, description: e.target.value })}
            required
            placeholder="Describe the role, responsibilities, and requirements..."
          />
        </Grid>
        <Grid size={{ xs: 12, md: 6 }}>
          <TextField
            fullWidth
            label="Location"
            value={formData.location}
            onChange={(e) => setFormData({ ...formData, location: e.target.value })}
            placeholder="e.g., Addis Ababa, Remote"
          />
        </Grid>
        <Grid size={{ xs: 12, md: 6 }}>
          <FormControl fullWidth required>
            <InputLabel>Job Type</InputLabel>
            <Select
              value={formData.jobType}
              onChange={(e) => setFormData({ ...formData, jobType: e.target.value })}
              label="Job Type"
            >
              <MenuItem value="full-time">Full-time</MenuItem>
              <MenuItem value="part-time">Part-time</MenuItem>
              <MenuItem value="contract">Contract</MenuItem>
              <MenuItem value="remote">Remote</MenuItem>
              <MenuItem value="internship">Internship</MenuItem>
            </Select>
          </FormControl>
        </Grid>
        <Grid size={{ xs: 12, md: 6 }}>
          <TextField
            fullWidth
            label="Minimum Salary"
            type="number"
            value={formData.salaryMin}
            onChange={(e) => setFormData({ ...formData, salaryMin: e.target.value })}
            placeholder="e.g., 30000"
          />
        </Grid>
        <Grid size={{ xs: 12, md: 6 }}>
          <TextField
            fullWidth
            label="Maximum Salary"
            type="number"
            value={formData.salaryMax}
            onChange={(e) => setFormData({ ...formData, salaryMax: e.target.value })}
            placeholder="e.g., 60000"
          />
        </Grid>
        <Grid size={{ xs: 12, md: 6 }}>
          <FormControl fullWidth>
            <InputLabel>Experience Level</InputLabel>
            <Select
              value={formData.experienceLevel}
              onChange={(e) => setFormData({ ...formData, experienceLevel: e.target.value })}
              label="Experience Level"
            >
              <MenuItem value="entry">Entry Level</MenuItem>
              <MenuItem value="junior">Junior</MenuItem>
              <MenuItem value="mid">Mid-Level</MenuItem>
              <MenuItem value="senior">Senior</MenuItem>
              <MenuItem value="lead">Lead</MenuItem>
            </Select>
          </FormControl>
        </Grid>
        <Grid size={{ xs: 12, md: 6 }}>
          <TextField
            fullWidth
            label="Category"
            value={formData.category}
            onChange={(e) => setFormData({ ...formData, category: e.target.value })}
            placeholder="e.g., Technology, Marketing, Design"
          />
        </Grid>
        <Grid size={{ xs: 12 }}>
          <Typography variant="subtitle2" sx={{ mb: 1, fontWeight: 600 }}>
            Required Skills
          </Typography>
          <Box sx={{ display: 'flex', gap: 1 }}>
            <TextField
              fullWidth
              label="Add a skill"
              value={skillInput}
              onChange={(e) => setSkillInput(e.target.value)}
              onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); addSkill(); } }}
              placeholder="e.g., React, Python, Project Management"
            />
            <Button variant="contained" onClick={addSkill} sx={{ minWidth: 100 }}>
              <AddIcon /> Add
            </Button>
          </Box>
          <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1, mt: 2 }}>
            {skills.length === 0 ? (
              <Typography variant="caption" sx={{ color: 'text.secondary' }}>
                No skills added yet. Add skills required for this job.
              </Typography>
            ) : (
              skills.map((s, i) => (
                <Chip
                  key={i}
                  label={s.name}
                  onDelete={() => removeSkill(i)}
                  deleteIcon={<DeleteIcon />}
                  color="primary"
                  variant="outlined"
                />
              ))
            )}
          </Box>
        </Grid>
        <Grid size={{ xs: 12 }}>
          <Button
            type="submit"
            variant="contained"
            fullWidth
            size="large"
            disabled={loading}
            sx={{ bgcolor: '#0369a1', py: 1.5 }}
          >
            {loading ? <CircularProgress size={24} /> : 'Post Job'}
          </Button>
        </Grid>
      </Grid>
    </Box>
  );
}
