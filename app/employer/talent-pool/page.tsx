'use client';

import { useEffect, useState, useMemo } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { useRouter } from 'next/navigation';
import {
  Box, Button, Card, CardContent, Chip, CircularProgress,
  Paper, TextField, Typography, InputAdornment, Avatar,
  Divider, Stack,
} from '@mui/material';
import SearchIcon from '@mui/icons-material/Search';
import PeopleIcon from '@mui/icons-material/People';
import WorkIcon from '@mui/icons-material/Work';

interface Candidate {
  seeker_id: string;
  seeker_name: string;
  seeker_email: string;
  jobs_applied: string[];       // all jobs this person applied to
  statuses: string[];           // all their statuses
  skills: string[];
  best_status: string;          // highest-ranked status
  application_count: number;
}

// Rank statuses — higher = more promising
const STATUS_RANK: Record<string, number> = {
  hired: 5, shortlisted: 4, reviewed: 3, applied: 2, rejected: 1,
};

export default function EmployerTalentPoolPage() {
  const { user, loading: authLoading } = useAuth();
  const router = useRouter();
  const [candidates, setCandidates] = useState<Candidate[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');

  useEffect(() => {
    if (!authLoading && !user) { router.push('/login'); return; }
    if (!authLoading && user && user.role !== 'employer' && user.role !== 'admin') { router.push('/dashboard'); return; }
    if (user) fetchPool();
  }, [user, authLoading]);

  const fetchPool = async () => {
    setLoading(true);
    const res = await fetch('/api/employer/candidates', { credentials: 'include' });
    if (res.ok) {
      const data = await res.json();
      // Deduplicate by seeker — merge their multiple applications into one card
      const map = new Map<string, Candidate>();
      for (const c of (data.candidates || [])) {
        const id = String(c.seeker_id);
        if (map.has(id)) {
          const existing = map.get(id)!;
          if (!existing.jobs_applied.includes(c.job_title)) existing.jobs_applied.push(c.job_title);
          if (!existing.statuses.includes(c.status)) existing.statuses.push(c.status);
          // merge skills
          for (const sk of (c.skills || [])) {
            if (!existing.skills.includes(sk)) existing.skills.push(sk);
          }
          // update best status
          if ((STATUS_RANK[c.status] ?? 0) > (STATUS_RANK[existing.best_status] ?? 0)) {
            existing.best_status = c.status;
          }
          existing.application_count += 1;
        } else {
          map.set(id, {
            seeker_id:         id,
            seeker_name:       c.seeker_name,
            seeker_email:      c.seeker_email,
            jobs_applied:      [c.job_title],
            statuses:          [c.status],
            skills:            [...(c.skills || [])],
            best_status:       c.status,
            application_count: 1,
          });
        }
      }
      // Sort by best status rank
      const sorted = [...map.values()].sort(
        (a, b) => (STATUS_RANK[b.best_status] ?? 0) - (STATUS_RANK[a.best_status] ?? 0)
      );
      setCandidates(sorted);
    }
    setLoading(false);
  };

  const filtered = useMemo(() => {
    let list = candidates;
    if (statusFilter !== 'all') list = list.filter(c => c.best_status === statusFilter);
    if (search.trim()) {
      const q = search.toLowerCase();
      list = list.filter(c =>
        c.seeker_name.toLowerCase().includes(q) ||
        c.seeker_email.toLowerCase().includes(q) ||
        c.skills.some(s => s.toLowerCase().includes(q))
      );
    }
    return list;
  }, [candidates, statusFilter, search]);

  const statusColor = (s: string): 'success' | 'primary' | 'warning' | 'error' | 'default' => {
    if (s === 'hired') return 'success';
    if (s === 'shortlisted') return 'primary';
    if (s === 'reviewed') return 'warning';
    if (s === 'rejected') return 'error';
    return 'default';
  };

  const initials = (name: string) =>
    name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2);

  if (authLoading || loading) {
    return <Box sx={{ display:'flex', justifyContent:'center', alignItems:'center', minHeight:'60vh' }}><CircularProgress /></Box>;
  }

  return (
    <>
      <Box sx={{ mb: 4, display:'flex', justifyContent:'space-between', flexWrap:'wrap', gap:2 }}>
        <Box>
          <Typography variant="h4" sx={{ fontWeight:800, mb:0.5 }}>Talent Pool</Typography>
          <Typography color="text.secondary">
            Unique candidates across all your jobs — deduplicated, ranked by best status.
            Use this to identify strong talent for future roles.
          </Typography>
        </Box>
        <Button variant="contained" onClick={fetchPool}>Refresh</Button>
      </Box>

      {/* Summary chips */}
      <Stack direction="row" spacing={1} sx={{ mb: 3, flexWrap:'wrap' }}>
        {['all', 'hired', 'shortlisted', 'reviewed', 'applied', 'rejected'].map(s => (
          <Chip
            key={s}
            label={s === 'all'
              ? `All (${candidates.length})`
              : `${s.charAt(0).toUpperCase()+s.slice(1)} (${candidates.filter(c=>c.best_status===s).length})`}
            onClick={() => setStatusFilter(s)}
            color={statusFilter === s ? 'primary' : 'default'}
            variant={statusFilter === s ? 'filled' : 'outlined'}
          />
        ))}
      </Stack>

      <TextField
        fullWidth placeholder="Search by name, email or skill…"
        value={search} onChange={e => setSearch(e.target.value)}
        slotProps={{ input: { startAdornment: <InputAdornment position="start"><SearchIcon /></InputAdornment> } }}
        sx={{ mb: 3 }}
      />

      {filtered.length === 0 ? (
        <Paper sx={{ p:6, textAlign:'center' }}>
          {candidates.length === 0 ? (
            <>
              <PeopleIcon sx={{ fontSize:48, color:'#D6D3D1', mb:1 }} />
              <Typography color="text.secondary" sx={{ mb:2 }}>
                No candidates yet. Talent appears here when job seekers apply to your jobs.
              </Typography>
              <Button variant="contained" onClick={() => router.push('/employer/jobs')}>Post a Job</Button>
            </>
          ) : (
            <Typography color="text.secondary">No candidates match your filter.</Typography>
          )}
        </Paper>
      ) : (
        <Box sx={{ display:'grid', gap:2, gridTemplateColumns:{ xs:'1fr', md:'repeat(2, 1fr)', lg:'repeat(3, 1fr)' } }}>
          {filtered.map(c => (
            <Card key={c.seeker_id} sx={{ border:'1px solid #E7E5E4', borderRadius:2 }}>
              <CardContent>
                <Box sx={{ display:'flex', alignItems:'center', gap:1.5, mb:1.5 }}>
                  <Avatar sx={{ bgcolor:'#1B4FDB', width:40, height:40, fontSize:14, fontWeight:700 }}>
                    {initials(c.seeker_name)}
                  </Avatar>
                  <Box sx={{ flex:1, minWidth:0 }}>
                    <Typography sx={{ fontWeight:700 }} noWrap>{c.seeker_name}</Typography>
                    <Typography variant="caption" color="text.secondary" noWrap>{c.seeker_email}</Typography>
                  </Box>
                  <Chip label={c.best_status} size="small" color={statusColor(c.best_status)} />
                </Box>

                <Divider sx={{ mb:1.5 }} />

                <Box sx={{ display:'flex', alignItems:'center', gap:0.5, mb:1 }}>
                  <WorkIcon sx={{ fontSize:14, color:'#A8A29E' }} />
                  <Typography variant="caption" color="text.secondary">
                    {c.jobs_applied.slice(0,2).join(', ')}{c.jobs_applied.length > 2 ? ` +${c.jobs_applied.length-2} more` : ''}
                  </Typography>
                </Box>

                <Box sx={{ display:'flex', flexWrap:'wrap', gap:0.5 }}>
                  {c.skills.slice(0,5).map(sk => (
                    <Chip key={sk} label={sk} size="small" sx={{ fontSize:10 }} />
                  ))}
                  {c.skills.length > 5 && (
                    <Chip label={`+${c.skills.length-5}`} size="small" variant="outlined" sx={{ fontSize:10 }} />
                  )}
                  {c.skills.length === 0 && (
                    <Typography variant="caption" color="text.secondary">No skills listed</Typography>
                  )}
                </Box>
              </CardContent>
              <Box sx={{ px:2, pb:2 }}>
                <Button size="small" fullWidth variant="outlined"
                  onClick={() => router.push('/employer/pipeline')}>
                  View in Pipeline
                </Button>
              </Box>
            </Card>
          ))}
        </Box>
      )}
    </>
  );
}
