'use client';

import { useState, useEffect } from 'react';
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

export interface SkillInput {
  name: string;
  importance: 'must-have' | 'nice-to-have';
}

export interface JobFormValues {
  title: string;
  companyName: string;
  description: string;
  location: string;
  salaryMin: string;
  salaryMax: string;
  jobType: string;
  experienceLevel: string;
  applicationDeadline: string;
}

interface Props {
  mode: 'create' | 'edit';
  initialValues: JobFormValues;
  initialSkills: SkillInput[];
  error: string;
  submitting: boolean;
  onSubmit: (values: JobFormValues, skills: SkillInput[]) => void;
  onCancel?: () => void;
}

export function JobForm({
  mode,
  initialValues,
  initialSkills,
  error,
  submitting,
  onSubmit,
  onCancel,
}: Props) {
  const [form, setForm] = useState(initialValues);
  const [skills, setSkills] = useState(initialSkills);

  useEffect(() => {
    setForm(initialValues);
    setSkills(initialSkills);
  }, [initialValues, initialSkills]);

  const updateSkill = (index: number, field: keyof SkillInput, value: string) => {
    const next = [...skills];
    next[index] = { ...next[index], [field]: value as SkillInput['importance'] };
    setSkills(next);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSubmit(form, skills.filter((s) => s.name.trim()));
  };

  return (
    <Paper component="form" onSubmit={handleSubmit} sx={{ p: 3 }}>
      {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}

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
            label="Min salary (ETB)"
            value={form.salaryMin}
            onChange={(e) => setForm({ ...form, salaryMin: e.target.value })}
          />
        </Grid>
        <Grid size={{ xs: 6, sm: 3 }}>
          <TextField
            fullWidth
            type="number"
            label="Max salary (ETB)"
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
            type="button"
            onClick={() => setSkills(skills.filter((_, j) => j !== i))}
            disabled={skills.length === 1}
          >
            <DeleteIcon />
          </IconButton>
        </Box>
      ))}
      <Button
        type="button"
        startIcon={<AddIcon />}
        onClick={() => setSkills([...skills, { name: '', importance: 'must-have' }])}
        sx={{ mb: 2 }}
      >
        Add skill
      </Button>

      <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap', mb: 2 }}>
        {skills.filter((s) => s.name).map((s, i) => (
          <Chip key={i} label={`${s.name} (${s.importance})`} size="small" />
        ))}
      </Box>

      <Box sx={{ display: 'flex', gap: 2 }}>
        <Button type="submit" variant="contained" disabled={submitting}>
          {submitting
            ? mode === 'create'
              ? 'Publishing…'
              : 'Saving…'
            : mode === 'create'
              ? 'Publish job'
              : 'Save changes'}
        </Button>
        {onCancel && (
          <Button type="button" variant="outlined" onClick={onCancel} disabled={submitting}>
            Cancel
          </Button>
        )}
      </Box>
    </Paper>
  );
}
