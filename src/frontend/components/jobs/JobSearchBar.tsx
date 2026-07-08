'use client';

import { useState, useEffect, useRef, useCallback } from 'react';
import { Autocomplete, TextField, CircularProgress } from '@mui/material';
import type { JobFilters } from '@shared/types/jobs';
import { trackEvent } from '@/lib/analytics/posthog.client';

interface Props {
  filters: JobFilters;
  onChange: (filters: JobFilters) => void;
  onSearch?: () => void;
}

export function JobSearchBar({ filters, onChange, onSearch }: Props) {
  const [inputValue, setInputValue] = useState(filters.search ?? '');
  const [options, setOptions] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Keep inputValue in sync when filters.search changes externally
  useEffect(() => {
    setInputValue(filters.search ?? '');
  }, [filters.search]);

  const fetchSuggestions = useCallback(async (q: string) => {
    if (!q || q.length < 1) {
      setOptions([]);
      return;
    }
    setLoading(true);
    try {
      const res = await fetch(
        `/api/search/autocomplete?q=${encodeURIComponent(q)}`
      );
      if (res.ok) {
        const data = await res.json();
        setOptions(data.suggestions ?? []);
      }
    } catch {
      setOptions([]);
    } finally {
      setLoading(false);
    }
  }, []);

  const handleInputChange = (_: React.SyntheticEvent, value: string) => {
    setInputValue(value);
    onChange({ ...filters, search: value });

    // Debounce autocomplete fetch by 300ms
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => {
      fetchSuggestions(value);
    }, 300);
  };

  const handleChange = (_: React.SyntheticEvent, value: string | null) => {
    const selected = value ?? '';
    setInputValue(selected);
    onChange({ ...filters, search: selected });
    if (selected) {
      onSearch?.();
      // Track search event — never blocks the action
      try {
        trackEvent('search_performed', { query: selected });
      } catch {}
    }
  };

  return (
    <Autocomplete
      freeSolo
      options={options}
      inputValue={inputValue}
      onInputChange={handleInputChange}
      onChange={handleChange}
      loading={loading}
      filterOptions={(x) => x} // server-side filtering — don't filter client-side
      sx={{ mb: 2 }}
      renderInput={(params) => (
        <TextField
          {...params}
          fullWidth
          size="small"
          label="Search jobs"
          placeholder="Title, company, skills..."
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              onSearch?.();
              // Track search on Enter key — never blocks the action
              try {
                if (inputValue) trackEvent('search_performed', { query: inputValue });
              } catch {}
            }
          }}
          slotProps={{
            input: {
              ...params,
              endAdornment: (
                <>
                  {loading ? <CircularProgress color="inherit" size={16} /> : null}
                  {params}
                </>
              ),
            },
          }}
        />
      )}
    />
  );
}
