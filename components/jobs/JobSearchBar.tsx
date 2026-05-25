'use client';

import { TextField } from '@mui/material';
import type { JobFilters } from '@/lib/types/jobs';

interface Props {
  filters: JobFilters;
  onChange: (filters: JobFilters) => void;
  onSearch?: () => void;
}

export function JobSearchBar({ filters, onChange, onSearch }: Props) {
  return (
    <TextField
      fullWidth
      size="small"
      label="Search jobs"
      placeholder="Title, company, skills..."
      value={filters.search ?? ''}
      onChange={(e) => onChange({ ...filters, search: e.target.value })}
      onKeyDown={(e) => {
        if (e.key === 'Enter') onSearch?.();
      }}
      sx={{ mb: 2 }}
    />
  );
}
