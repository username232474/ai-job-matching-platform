'use client';

import {
  Paper,
  Typography,
  TextField,
  MenuItem,
  FormControlLabel,
  Checkbox,
  Button,
  Box,
  Divider,
} from '@mui/material';
import type { JobFilters, JobType, ExperienceLevel } from '@/lib/types/jobs';

const JOB_TYPES: { value: JobType | ''; label: string }[] = [
  { value: '', label: 'All types' },
  { value: 'full-time', label: 'Full-time' },
  { value: 'part-time', label: 'Part-time' },
  { value: 'contract', label: 'Contract' },
  { value: 'remote', label: 'Remote' },
];

const LEVELS: { value: ExperienceLevel | ''; label: string }[] = [
  { value: '', label: 'All levels' },
  { value: 'entry', label: 'Entry' },
  { value: 'mid', label: 'Mid' },
  { value: 'senior', label: 'Senior' },
  { value: 'lead', label: 'Lead' },
];

interface Props {
  filters: JobFilters;
  onChange: (filters: JobFilters) => void;
  onApply: () => void;
  onReset: () => void;
}

export function JobFiltersSidebar({ filters, onChange, onApply, onReset }: Props) {
  const set = (key: keyof JobFilters, value: JobFilters[keyof JobFilters]) => {
    onChange({ ...filters, [key]: value });
  };

  return (
    <Paper sx={{ p: 2.5, position: 'sticky', top: 16 }}>
      <Typography variant="h6" gutterBottom>
        Filters
      </Typography>
      <Divider sx={{ mb: 2 }} />

      <TextField
        fullWidth
        size="small"
        label="Search"
        placeholder="Title, company, skills..."
        value={filters.search ?? ''}
        onChange={(e) => set('search', e.target.value)}
        sx={{ mb: 2 }}
      />
      <TextField
        fullWidth
        size="small"
        label="Location"
        value={filters.location ?? ''}
        onChange={(e) => set('location', e.target.value)}
        sx={{ mb: 2 }}
      />
      <TextField
        fullWidth
        size="small"
        select
        label="Job type"
        value={filters.jobType ?? ''}
        onChange={(e) => set('jobType', e.target.value as JobType | '')}
        sx={{ mb: 2 }}
      >
        {JOB_TYPES.map((o) => (
          <MenuItem key={o.value || 'all'} value={o.value}>
            {o.label}
          </MenuItem>
        ))}
      </TextField>
      <TextField
        fullWidth
        size="small"
        select
        label="Experience"
        value={filters.experienceLevel ?? ''}
        onChange={(e) => set('experienceLevel', e.target.value as ExperienceLevel | '')}
        sx={{ mb: 2 }}
      >
        {LEVELS.map((o) => (
          <MenuItem key={o.value || 'all'} value={o.value}>
            {o.label}
          </MenuItem>
        ))}
      </TextField>
      <TextField
        fullWidth
        size="small"
        type="number"
        label="Min salary (ETB)"
        value={filters.salaryMin ?? ''}
        onChange={(e) =>
          set('salaryMin', e.target.value ? Number(e.target.value) : undefined)
        }
        sx={{ mb: 2 }}
      />
      <FormControlLabel
        control={
          <Checkbox
            checked={!!filters.remoteOnly}
            onChange={(e) => set('remoteOnly', e.target.checked)}
          />
        }
        label="Remote only"
        sx={{ mb: 2, display: 'block' }}
      />

      <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
        <Button variant="contained" fullWidth onClick={onApply}>
          Apply filters
        </Button>
        <Button variant="outlined" fullWidth onClick={onReset}>
          Reset
        </Button>
      </Box>
    </Paper>
  );
}
