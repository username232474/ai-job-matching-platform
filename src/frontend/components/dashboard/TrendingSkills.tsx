'use client';

import { useEffect, useState } from 'react';
import {
  Paper,
  Typography,
  List,
  ListItem,
  ListItemText,
  Skeleton,
  Box,
} from '@mui/material';

interface TrendingSkill {
  name: string;
  demand: number;
}

function SkillRowSkeleton() {
  return (
    <ListItem disableGutters sx={{ py: 0.75 }}>
      <ListItemText
        primary={<Skeleton variant="text" width="55%" height={20} />}
        secondary={<Skeleton variant="text" width="30%" height={16} />}
      />
    </ListItem>
  );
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
      <Paper sx={{ p: 3 }}>
        <Skeleton variant="text" width="50%" height={32} sx={{ mb: 1 }} />
        <Skeleton variant="text" width="70%" height={20} sx={{ mb: 2 }} />
        <List dense>
          <SkillRowSkeleton />
          <SkillRowSkeleton />
          <SkillRowSkeleton />
          <SkillRowSkeleton />
          <SkillRowSkeleton />
        </List>
      </Paper>
    );
  }

  return (
    <Paper sx={{ p: 3 }}>
      <Typography variant="h6" gutterBottom>
        Market insights
      </Typography>
      <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
        {activeJobs > 0 ? `${activeJobs} active jobs · trending skills in demand` : 'No active jobs yet'}
      </Typography>
      <List dense>
        {skills.length === 0 ? (
          <Typography variant="body2" color="text.secondary">
            Trending skills will appear here once employers start posting jobs.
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
