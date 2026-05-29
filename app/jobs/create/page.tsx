'use client';

import { useState, useEffect } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { useRouter } from 'next/navigation';
import {
  Container, Box, Typography, TextField, Button, Paper, Grid,
  FormControl, InputLabel, Select, MenuItem, Chip, IconButton,
  Alert, CircularProgress
} from '@mui/material';
import AddIcon from '@mui/icons-material/Add';
import DeleteIcon from '@mui/icons-material/Delete';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';

export default function CreateJobPage() {
  const { user, loading: authLoading } = useAuth();
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [skillInput, setSkillInput] = useState('');
  const [skills, setSkills] = useState<{ name: string; importance: string }[]>([]);
  
  const [form, setForm] = useState({
    title: '', description: '', location: '', salaryMin: '', salaryMax: '',
    jobType: '', experienceLevel: '', category: ''
  });

  useEffect(() => {
    if (!authLoading && !user) router.push('/login');
    if (user && user.role !== 'employer') router.push('/dashboard');
  }, [user, authLoading]);

  const addSkill = () => {
    if (!skillInput.trim()) return;
    setSkills([...skills, { name: skillInput.trim(), importance: 'must_have' }]);
    setSkillInput('');
  };

  const removeSkill = (idx: number) => setSkills(skills.filter((_, i) => i !== idx));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await fetch('/api/jobs', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...form, requiredSkills: skills }),
      });
      if (res.ok) {
        setSuccess('Job posted!');
        setTimeout(() => router.push('/employer/jobs'), 2000);
      } else {
        setError('Failed to post job');
      }
    } catch {
      setError('Error');
    } finally {
      setLoading(false);
    }
  };

  if (authLoading) return <CircularProgress />;

  return (
    <Container maxWidth="md" sx={{ py: 4 }}>
      <Box sx={{ display: 'flex', alignItems: 'center', mb: 3 }}>
        <IconButton onClick={() => router.back()}><ArrowBackIcon /></IconButton>
        <Typography variant="h4" sx={{ fontWeight: 800 }}>Post a Job</Typography>
      </Box>

      <Paper sx={{ p: 4 }}>
        {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}
        {success && <Alert severity="success" sx={{ mb: 2 }}>{success}</Alert>}

        <form onSubmit={handleSubmit}>
          <Grid container spacing={3}>
            <Grid size={{ xs: 12 }}>
              <TextField fullWidth label="Job Title *" required value={form.title} onChange={e => setForm({ ...form, title: e.target.value })} />
            </Grid>
            <Grid size={{ xs: 12 }}>
              <TextField fullWidth label="Description *" multiline rows={6} required value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} />
            </Grid>
            <Grid size={{ xs: 12, md: 6 }}>
              <TextField fullWidth label="Location" value={form.location} onChange={e => setForm({ ...form, location: e.target.value })} />
            </Grid>
            <Grid size={{ xs: 12, md: 6 }}>
              <FormControl fullWidth required>
                <InputLabel>Job Type</InputLabel>
                <Select value={form.jobType} onChange={e => setForm({ ...form, jobType: e.target.value })}>
                  <MenuItem value="Full-time">Full-time</MenuItem>
                  <MenuItem value="Part-time">Part-time</MenuItem>
                  <MenuItem value="Contract">Contract</MenuItem>
                  <MenuItem value="Remote">Remote</MenuItem>
                </Select>
              </FormControl>
            </Grid>
            <Grid size={{ xs: 12, md: 6 }}>
              <TextField fullWidth label="Min Salary" type="number" value={form.salaryMin} onChange={e => setForm({ ...form, salaryMin: e.target.value })} />
            </Grid>
            <Grid size={{ xs: 12, md: 6 }}>
              <TextField fullWidth label="Max Salary" type="number" value={form.salaryMax} onChange={e => setForm({ ...form, salaryMax: e.target.value })} />
            </Grid>
            <Grid size={{ xs: 12, md: 6 }}>
              <FormControl fullWidth>
                <InputLabel>Experience Level</InputLabel>
                <Select value={form.experienceLevel} onChange={e => setForm({ ...form, experienceLevel: e.target.value })}>
                  <MenuItem value="Entry">Entry Level</MenuItem>
                  <MenuItem value="Junior">Junior</MenuItem>
                  <MenuItem value="Mid-Level">Mid-Level</MenuItem>
                  <MenuItem value="Senior">Senior</MenuItem>
                </Select>
              </FormControl>
            </Grid>
            <Grid size={{ xs: 12 }}>
              <Box sx={{ display: 'flex', gap: 1 }}>
                <TextField fullWidth label="Add Skill" value={skillInput} onChange={e => setSkillInput(e.target.value)} onKeyPress={e => e.key === 'Enter' && addSkill()} />
                <Button variant="contained" onClick={addSkill}><AddIcon /></Button>
              </Box>
              <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1, mt: 2 }}>
                {skills.map((s, i) => (
                  <Chip key={i} label={s.name} onDelete={() => removeSkill(i)} color="primary" />
                ))}
              </Box>
            </Grid>
            <Grid size={{ xs: 12 }}>
              <Button type="submit" variant="contained" fullWidth size="large" disabled={loading} sx={{ bgcolor: '#667eea' }}>
                {loading ? <CircularProgress size={24} /> : 'Post Job'}
              </Button>
            </Grid>
          </Grid>
        </form>
      </Paper>
    </Container>
  );
}
