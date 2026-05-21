'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  Typography,
  TextField,
  Button,
  Paper,
  MenuItem,
  Box,
  Alert,
  IconButton,
  Chip,
  Grid,
} from '@mui/material';
import AddIcon from '@mui/icons-material/Add';
import DeleteIcon from '@mui/icons-material/Delete';
import { useAuth } from '@/contexts/AuthContext';
import { AppShell } from '@/components/layout/AppShell';

interface SkillInput {
  name: string;
  importance: 'must-have' | 'nice-to-have';
}

export default function CreateJobPage() {
  const { user, loading: authLoading } = useAuth();
  const router = useRouter();
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [skills, setSkills] = useState<SkillInput[]>([{ name: '', importance: 'must-have' }]);
  const [form, setForm] = useState({
    title: '',
    companyName: '',
    description: '',
    location: '',
    salaryMin: '',
    salaryMax: '',
    jobType: 'full-time',
    experienceLevel: 'mid',
    applicationDeadline: '',
  });

  if (authLoading) return null;
  const role = user?.role?.toUpperCase() ?? '';
  if (!user || (!role.includes('EMPLOYER') && !role.includes('ADMIN'))) {
    return (
      <AppShell>
        <Alert severity="warning">Only employers can post jobs.</Alert>
      </AppShell>
    );
  }

  const updateSkill = (index: number, field: keyof SkillInput, value: string) => {
    const next = [...skills];
    next[index] = { ...next[index], [field]: value as SkillInput['importance'] };
    setSkills(next);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const res = await fetch('/api/jobs', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({
          ...form,
          salaryMin: form.salaryMin ? Number(form.salaryMin) : null,
          salaryMax: form.salaryMax ? Number(form.salaryMax) : null,
          applicationDeadline: form.applicationDeadline || null,
          skills: skills.filter((s) => s.name.trim()),
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to create job');
      router.push(`/jobs/${data.job.id}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create job');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AppShell maxWidth="md">
      <Typography variant="h4" gutterBottom>
        Post a new job
      </Typography>
      {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}

      <Paper component="form" onSubmit={handleSubmit} sx={{ p: 3 }}>
        <Grid container spacing={2}>
          <Grid size={{ xs: 12 }}>
            <TextField
              fullWidth
              required
              label="Job title"
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
            />
          </Grid>
          <Grid size={{ xs: 12, sm: 6 }}>
            <TextField
              fullWidth
              label="Company name"
              value={form.companyName}
              onChange={(e) => setForm({ ...form, companyName: e.target.value })}
            />
          </Grid>
          <Grid size={{ xs: 12, sm: 6 }}>
            <TextField
              fullWidth
              label="Location"
              value={form.location}
              onChange={(e) => setForm({ ...form, location: e.target.value })}
            />
          </Grid>
          <Grid size={{ xs: 12 }}>
            <TextField
              fullWidth
              required
              multiline
              rows={5}
              label="Description"
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
            />
          </Grid>
          <Grid size={{ xs: 6, sm: 3 }}>
            <TextField
              fullWidth
              type="number"
              label="Min salary"
              value={form.salaryMin}
              onChange={(e) => setForm({ ...form, salaryMin: e.target.value })}
            />
          </Grid>
          <Grid size={{ xs: 6, sm: 3 }}>
            <TextField
              fullWidth
              type="number"
              label="Max salary"
              value={form.salaryMax}
              onChange={(e) => setForm({ ...form, salaryMax: e.target.value })}
            />
          </Grid>
          <Grid size={{ xs: 6, sm: 3 }}>
            <TextField
              fullWidth
              select
              label="Job type"
              value={form.jobType}
              onChange={(e) => setForm({ ...form, jobType: e.target.value })}
            >
              {['full-time', 'part-time', 'contract', 'remote'].map((t) => (
                <MenuItem key={t} value={t}>{t}</MenuItem>
              ))}
            </TextField>
          </Grid>
          <Grid size={{ xs: 6, sm: 3 }}>
            <TextField
              fullWidth
              select
              label="Experience"
              value={form.experienceLevel}
              onChange={(e) => setForm({ ...form, experienceLevel: e.target.value })}
            >
              {['entry', 'mid', 'senior', 'lead'].map((l) => (
                <MenuItem key={l} value={l}>{l}</MenuItem>
              ))}
            </TextField>
          </Grid>
          <Grid size={{ xs: 12, sm: 6 }}>
            <TextField
              fullWidth
              type="date"
              label="Application deadline"
              value={form.applicationDeadline}
              onChange={(e) => setForm({ ...form, applicationDeadline: e.target.value })}
              slotProps={{ inputLabel: { shrink: true } }}
            />
          </Grid>
        </Grid>

        <Typography variant="h6" sx={{ mt: 3, mb: 1 }}>
          Required skills
        </Typography>
        {skills.map((sk, i) => (
          <Box key={i} sx={{ display: 'flex', gap: 1, mb: 1, alignItems: 'center' }}>
            <TextField
              size="small"
              label="Skill"
              value={sk.name}
              onChange={(e) => updateSkill(i, 'name', e.target.value)}
              sx={{ flex: 2 }}
            />
            <TextField
              size="small"
              select
              label="Importance"
              value={sk.importance}
              onChange={(e) => updateSkill(i, 'importance', e.target.value)}
              sx={{ flex: 1 }}
            >
              <MenuItem value="must-have">Must-have</MenuItem>
              <MenuItem value="nice-to-have">Nice-to-have</MenuItem>
            </TextField>
            <IconButton
              onClick={() => setSkills(skills.filter((_, j) => j !== i))}
              disabled={skills.length === 1}
            >
              <DeleteIcon />
            </IconButton>
          </Box>
        ))}
        <Button
          startIcon={<AddIcon />}
          onClick={() => setSkills([...skills, { name: '', importance: 'must-have' }])}
          sx={{ mb: 2 }}
        >
          Add skill
        </Button>

        <Box sx={{ display: 'flex', gap: 2, flexWrap: 'wrap' }}>
          {skills.filter((s) => s.name).map((s, i) => (
            <Chip key={i} label={`${s.name} (${s.importance})`} size="small" />
          ))}
        </Box>

        <Button
          type="submit"
          variant="contained"
          fullWidth
          sx={{ mt: 3 }}
          disabled={submitting}
        >
          {submitting ? 'Creating & generating AI embedding...' : 'Publish job'}
        </Button>
      </Paper>
    </AppShell>
  );
}
