'use client';

import { useEffect, useState } from 'react';
import { Paper, Typography, List, ListItem, ListItemText, CircularProgress } from '@mui/material';

interface TrendingSkill {
  name: string;
  demand: number;
}

export function TrendingSkills() {
  const [skills, setSkills] = useState<TrendingSkill[]>([]);
  const [activeJobs, setActiveJobs] = useState(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch('/api/recommendations/trending', { credentials: 'include' })
      .then((r) => r.json())
      .then((data) => {
        setSkills(data.trendingSkills ?? []);
        setActiveJobs(data.activeJobs ?? 0);
      })
      .catch(() => setSkills([]))
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <Paper sx={{ p: 2, textAlign: 'center' }}>
        <CircularProgress size={28} />
      </Paper>
    );
  }

  return (
    <Paper sx={{ p: 3 }}>
      <Typography variant="h6" gutterBottom>
        Market insights
      </Typography>
      <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
        {activeJobs} active jobs · trending skills in demand
      </Typography>
      <List dense>
        {skills.length === 0 ? (
          <Typography variant="body2" color="text.secondary">
            Post jobs to see trending skills.
          </Typography>
        ) : (
          skills.map((s) => (
            <ListItem key={s.name} disableGutters>
              <ListItemText primary={s.name} secondary={`${s.demand} job(s)`} />
            </ListItem>
          ))
        )}
      </List>
    </Paper>
  );
}
