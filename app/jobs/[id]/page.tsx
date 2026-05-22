'use client';

import { useState, useEffect } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { useRouter } from 'next/navigation';
import { Container, Box, Typography, Button, Paper, Chip, Divider, Grid, IconButton, Alert, CircularProgress, Tab, Tabs } from '@mui/material';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import LocationOnIcon from '@mui/icons-material/LocationOn';
import AttachMoneyIcon from '@mui/icons-material/AttachMoney';
import WorkIcon from '@mui/icons-material/Work';
import BusinessIcon from '@mui/icons-material/Business';
import MatchScore from '@/components/matching/MatchScore';
import SkillGapChart from '@/components/matching/SkillGapChart';

export default function JobDetailPage({ params }: { params: { id: string } }) {
  const { user } = useAuth();
  const router = useRouter();
  const [job, setJob] = useState<any>(null);
  const [skills, setSkills] = useState([]);
  const [loading, setLoading] = useState(true);
  const [match, setMatch] = useState<any>(null);
  const [gap, setGap] = useState<any>(null);
  const [matchLoading, setMatchLoading] = useState(false);
  const [tab, setTab] = useState(0);

  useEffect(() => {
    fetchJob();
    if (user) {
      fetchMatch();
      fetchGap();
    }
  }, [params.id, user]);

  const fetchJob = async () => {
    const res = await fetch(`/api/jobs/${params.id}`);
    const data = await res.json();
    setJob(data.job);
    setSkills(data.skills);
    setLoading(false);
  };

  const fetchMatch = async () => {
    setMatchLoading(true);
    const res = await fetch(`/api/matching?jobId=${params.id}`);
    const data = await res.json();
    setMatch(data.match);
    setMatchLoading(false);
  };

  const fetchGap = async () => {
    const res = await fetch('/api/matching/skill-gap', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ jobId: parseInt(params.id) }),
    });
    const data = await res.json();
    setGap(data.gap);
  };

  if (loading) return <CircularProgress />;
  if (!job) return <Alert severity="error">Job not found</Alert>;

  return (
    <Container maxWidth="lg" sx={{ py: 4 }}>
      <IconButton onClick={() => router.back()} sx={{ mb: 2 }}><ArrowBackIcon /></IconButton>
      
      <Grid container spacing={3}>
        <Grid size={{ xs: 12, md: 8 }}>
          <Paper sx={{ p: 4 }}>
            <Typography variant="h4" sx={{ fontWeight: 700 }}>{job.title}</Typography>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, my: 2 }}>
              <BusinessIcon fontSize="small" color="action" />
              <Typography variant="body1" color="text.secondary">{job.company}</Typography>
            </Box>
            <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 2, mb: 3 }}>
              <Chip icon={<LocationOnIcon />} label={job.location || 'Remote'} />
              <Chip icon={<AttachMoneyIcon />} label={`$${job.salary_min?.toLocaleString() || '0'} - $${job.salary_max?.toLocaleString() || '0'}`} />
              <Chip icon={<WorkIcon />} label={job.job_type} />
            </Box>

            <Tabs value={tab} onChange={(e, v) => setTab(v)} sx={{ mb: 2 }}>
              <Tab label="Description" />
              <Tab label="AI Match Analysis" />
            </Tabs>

            {tab === 0 && (
              <>
                <Typography variant="body1" sx={{ whiteSpace: 'pre-wrap' }}>{job.description}</Typography>
                {skills.length > 0 && (
                  <>
                    <Divider sx={{ my: 2 }} />
                    <Typography variant="h6">Required Skills</Typography>
                    <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1, mt: 1 }}>
                      {skills.map((s: any) => <Chip key={s.id} label={s.name} color="primary" />)}
                    </Box>
                  </>
                )}
              </>
            )}

            {tab === 1 && (
              <>
                <MatchScore score={match?.score || 0} matched={match?.matched || []} missing={match?.missing || []} loading={matchLoading} />
                <Divider sx={{ my: 2 }} />
                <SkillGapChart gap={gap} loading={matchLoading} />
              </>
            )}
          </Paper>
        </Grid>

        <Grid size={{ xs: 12, md: 4 }}>
          <Paper sx={{ p: 3, position: 'sticky', top: 20 }}>
            <Typography variant="h6">Job Summary</Typography>
            <Box sx={{ my: 2 }}>
              <Typography variant="caption" color="text.secondary">Posted</Typography>
              <Typography>{new Date(job.created_at).toLocaleDateString()}</Typography>
            </Box>
            <Button fullWidth variant="contained" sx={{ bgcolor: '#667eea' }}>Apply Now</Button>
          </Paper>
        </Grid>
      </Grid>
    </Container>
  );
}
