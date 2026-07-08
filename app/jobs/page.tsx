'use client';

import { useState, useEffect, useCallback, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/contexts/AuthContext';
import { AppShell } from '@/components/layout/AppShell';
import {
  Container, Box, Typography, TextField, Button, Paper, Grid,
  FormControl, InputLabel, Select, MenuItem, Chip, CircularProgress,
  InputAdornment, Card, CardContent, Alert, Pagination, Tooltip,
  IconButton, Divider,
} from '@mui/material';
import SearchIcon from '@mui/icons-material/Search';
import LocationOnIcon from '@mui/icons-material/LocationOn';
import WorkIcon from '@mui/icons-material/Work';
import BookmarkBorderIcon from '@mui/icons-material/BookmarkBorder';
import BookmarkIcon from '@mui/icons-material/Bookmark';
import AddCircleOutlineIcon from '@mui/icons-material/AddCircleOutlined';
import FilterListOffIcon from '@mui/icons-material/FilterListOff';
import OpenInNewIcon from '@mui/icons-material/OpenInNew';
import TrendingUpIcon from '@mui/icons-material/TrendingUp';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import HomeIcon from '@mui/icons-material/Home';
import { MatchExplanation, type MatchExplanationData } from '@/components/jobs/MatchExplanation';

const PAGE_SIZE = 9;

interface Job {
  id: string; title: string; description: string; location: string;
  salary_min?: number; salary_max?: number; job_type: string;
  experience_level: string; company: string; created_at: string; matchScore?: number;
  matchExplanation?: MatchExplanationData;
}

function normalizeJob(row: Record<string, unknown>): Job {
  return {
    id: String(row.id),
    title: String(row.title ?? ''),
    description: String(row.description ?? ''),
    location: String(row.location ?? ''),
    salary_min: row.salary_min != null || row.salaryMin != null ? Number(row.salary_min ?? row.salaryMin) : undefined,
    salary_max: row.salary_max != null || row.salaryMax != null ? Number(row.salary_max ?? row.salaryMax) : undefined,
    job_type: String(row.job_type ?? row.jobType ?? 'Full-time'),
    experience_level: String(row.experience_level ?? row.experienceLevel ?? ''),
    company: String(row.company ?? row.companyName ?? row.employer_company ?? 'Company'),
    created_at: String(row.created_at ?? row.createdAt ?? ''),
    matchScore: row.matchScore != null ? Number(row.matchScore) : undefined,
    matchExplanation: row.matchExplanation as MatchExplanationData | undefined,
  };
}

// ── Job Card ───────────────────────────────────────────────────────────────
interface JobCardProps {
  job: Job;
  isSaved: boolean;
  isJobSeeker: boolean;
  isEmployer: boolean;
  onViewDetails: () => void;
  onSaveToggle: () => void;
}

const JobCard = ({ job, isSaved, isJobSeeker, isEmployer, onViewDetails, onSaveToggle }: JobCardProps) => {
  const postedAgo = useMemo(() => {
    if (!job.created_at) return '';
    const diff = Math.floor((Date.now() - new Date(job.created_at).getTime()) / 86400000);
    if (diff === 0) return 'Today';
    if (diff === 1) return '1 day ago';
    if (diff < 30) return `${diff} days ago`;
    return new Date(job.created_at).toLocaleDateString();
  }, [job.created_at]);

  return (
    <Card
      sx={{
        height: '100%', display: 'flex', flexDirection: 'column',
        borderRadius: 3, boxShadow: 2,
        '&:hover': { transform: 'translateY(-4px)', boxShadow: 6 },
        transition: 'all 0.25s',
        border: '1px solid #E7E5E4',
      }}
    >
      <CardContent sx={{ p: 3, flex: 1, display: 'flex', flexDirection: 'column' }}>
        {/* Header row */}
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 1, mb: 1 }}>
          <Typography
            variant="h6"
            sx={{ fontWeight: 700, color: '#292524', lineHeight: 1.3, cursor: 'pointer', '&:hover': { color: '#1B4FDB' } }}
            onClick={onViewDetails}
          >
            {job.title}
          </Typography>

          {/* Save button — job seekers only */}
          {isJobSeeker && (
            <Tooltip title={isSaved ? 'Remove from saved' : 'Save job'}>
              <IconButton
                size="small"
                onClick={(e) => { e.stopPropagation(); onSaveToggle(); }}
                sx={{ color: isSaved ? '#1B4FDB' : '#A8A29E', flexShrink: 0, mt: -0.5 }}
              >
                {isSaved ? <BookmarkIcon fontSize="small" /> : <BookmarkBorderIcon fontSize="small" />}
              </IconButton>
            </Tooltip>
          )}
        </Box>

        {/* Company */}
        <Typography variant="body2" color="text.secondary" sx={{ mb: 2, fontWeight: 500 }}>
          {job.company}
        </Typography>

        {/* Tags */}
        <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.75, mb: 2 }}>
          <Chip label={job.location || 'Remote'} size="small" variant="outlined" sx={{ borderRadius: 1, fontSize: '0.7rem' }} />
          <Chip label={job.job_type || 'Full-time'} size="small" variant="outlined" sx={{ borderRadius: 1, fontSize: '0.7rem' }} />
          {job.experience_level && (
            <Chip label={job.experience_level} size="small" variant="outlined" sx={{ borderRadius: 1, fontSize: '0.7rem' }} />
          )}
          {job.salary_min ? (
            <Chip label={`$${job.salary_min.toLocaleString()}+`} size="small" color="primary" variant="outlined" sx={{ borderRadius: 1, fontSize: '0.7rem' }} />
          ) : null}
        </Box>

        {/* AI match explanation — job seekers with profile */}
        {isJobSeeker && job.matchExplanation && (
          <Box sx={{ mb: 2 }}>
            <MatchExplanation data={job.matchExplanation} compact />
          </Box>
        )}

        {/* Simple match badge fallback */}
        {isJobSeeker && !job.matchExplanation && job.matchScore != null && job.matchScore > 0 && (
          <Box sx={{ mb: 2 }}>
            <Chip
              icon={<TrendingUpIcon sx={{ fontSize: '14px !important' }} />}
              label={`${Math.round(job.matchScore)}% match`}
              size="small"
              color={job.matchScore >= 70 ? 'success' : 'warning'}
              sx={{ fontSize: '0.7rem' }}
            />
          </Box>
        )}

        {/* Legacy badge for non-seekers */}
        {!isJobSeeker && job.matchScore != null && job.matchScore > 0 && (
          <Box sx={{ mb: 2 }}>
            <Chip
              icon={<TrendingUpIcon sx={{ fontSize: '14px !important' }} />}
              label={`${Math.round(job.matchScore)}% match`}
              size="small"
              color={job.matchScore >= 70 ? 'success' : 'warning'}
              sx={{ fontSize: '0.7rem' }}
            />
          </Box>
        )}

        {/* Description preview */}
        <Typography
          variant="body2"
          color="text.secondary"
          sx={{ mb: 2, flex: 1, overflow: 'hidden', display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', lineHeight: 1.5 }}
        >
          {job.description}
        </Typography>

        {/* Posted date */}
        {postedAgo && (
          <Typography variant="caption" color="text.disabled" sx={{ mb: 2 }}>
            Posted {postedAgo}
          </Typography>
        )}

        <Divider sx={{ mb: 2 }} />

        {/* Action buttons */}
        <Box sx={{ display: 'flex', gap: 1 }}>
          <Button
            variant="contained"
            size="small"
            fullWidth
            onClick={onViewDetails}
            endIcon={<OpenInNewIcon sx={{ fontSize: '14px !important' }} />}
            sx={{
              borderRadius: 2, fontWeight: 600, fontSize: '0.8rem',
              background: 'linear-gradient(135deg, #1B4FDB 0%, #2563EB 100%)',
              '&:hover': { background: 'linear-gradient(135deg, #1E40AF 0%, #1E40AF 100%)' },
            }}
          >
            {isJobSeeker ? 'View & Apply' : 'View Details'}
          </Button>

          {/* Employer: quick edit shortcut */}
          {isEmployer && (
            <Tooltip title="Post a similar job">
              <Button
                variant="outlined"
                size="small"
                sx={{ borderRadius: 2, fontWeight: 600, fontSize: '0.8rem', borderColor: '#1B4FDB', color: '#1B4FDB', minWidth: 40, px: 1 }}
                onClick={(e) => { e.stopPropagation(); onViewDetails(); }}
              >
                View
              </Button>
            </Tooltip>
          )}
        </Box>
      </CardContent>
    </Card>
  );
};

// ── Main page ──────────────────────────────────────────────────────────────
export default function JobsPage() {
  const router = useRouter();
  const { user } = useAuth();
  const [jobs, setJobs] = useState<Job[]>([]);
  const [aiSearch, setAiSearch] = useState(false);
  const [featuredJobs, setFeaturedJobs] = useState<Job[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [debouncedSearchTerm, setDebouncedSearchTerm] = useState('');
  const [location, setLocation] = useState('');
  const [jobType, setJobType] = useState('');
  const [experienceLevel, setExperienceLevel] = useState('');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);

  // Saved jobs set — only for job seekers
  const [savedJobIds, setSavedJobIds] = useState<Set<string>>(new Set());
  const [savingId, setSavingId] = useState<string | null>(null);

  const isJobSeeker = !!user && (user.role === 'job_seeker' || user.role.toLowerCase().includes('seeker'));
  const isEmployer  = !!user && (user.role === 'employer'   || user.role.toLowerCase().includes('employer'));

  // Debounce search
  useEffect(() => {
    const t = setTimeout(() => setDebouncedSearchTerm(searchTerm), 300);
    return () => clearTimeout(t);
  }, [searchTerm]);

  // Reset page on filter change
  useEffect(() => { setPage(1); }, [debouncedSearchTerm, location, jobType, experienceLevel, aiSearch]);

  // Load saved job IDs once (job seekers only)
  useEffect(() => {
    if (!isJobSeeker) return;
    fetch('/api/saved-jobs', { credentials: 'include' })
      .then((r) => (r.ok ? r.json() : { savedJobs: [] }))
      .then((d) => {
        const ids = (d.savedJobs ?? []).map((s: { job?: { id: string }; jobId?: string }) =>
          s.job?.id ?? s.jobId ?? ''
        );
        setSavedJobIds(new Set(ids.filter(Boolean)));
      })
      .catch(() => {});
  }, [isJobSeeker]);

  const hasActiveFilters = !!(debouncedSearchTerm || location || jobType || experienceLevel);

  const clearFilters = useCallback(() => {
    setSearchTerm('');
    setLocation('');
    setJobType('');
    setExperienceLevel('');
  }, []);

  const fetchJobs = useCallback(async (currentPage: number) => {
    setLoading(true);
    setError(null);
    try {
      // AI semantic search for job seekers
      if (isJobSeeker && aiSearch && debouncedSearchTerm.trim().length > 0) {
        const params = new URLSearchParams({ q: debouncedSearchTerm.trim(), pageSize: String(PAGE_SIZE) });
        const res = await fetch(`/api/search/semantic?${params}`, { credentials: 'include' });
        const data = await res.json();
        if (res.ok) {
          const all = (data.jobs ?? []).map((j: Record<string, unknown>) => normalizeJob(j));
          setTotal(all.length); setTotalPages(1);
          setJobs(all); return;
        }
      }

      const params = new URLSearchParams({ page: String(currentPage), pageSize: String(PAGE_SIZE) });
      if (isJobSeeker) params.append('includeMatch', '1');
      if (debouncedSearchTerm) params.append('search', debouncedSearchTerm);
      if (location)         params.append('location', location);
      if (jobType)          params.append('jobType', jobType);
      if (experienceLevel)  params.append('experienceLevel', experienceLevel);

      const res = await fetch(`/api/jobs?${params}`, { credentials: 'include' });
      const data = await res.json();
      if (res.ok) {
        setJobs((data.jobs || []).map((j: Record<string, unknown>) => normalizeJob(j)));
        setTotal(data.total ?? 0);
        setTotalPages(data.totalPages ?? 1);
      } else {
        setError(data.error || 'Failed to fetch jobs');
      }
    } catch {
      setError('An error occurred while fetching jobs');
    } finally {
      setLoading(false);
    }
  }, [debouncedSearchTerm, location, jobType, experienceLevel, aiSearch, isJobSeeker]);

  const fetchFeaturedJobs = useCallback(async () => {
    try {
      const res = await fetch('/api/jobs?limit=4');
      const data = await res.json();
      if (res.ok) setFeaturedJobs((data.jobs || []).map((j: Record<string, unknown>) => normalizeJob(j)));
    } catch { /* ignore */ }
  }, []);

  useEffect(() => { fetchJobs(page); }, [fetchJobs, page]);
  useEffect(() => { fetchFeaturedJobs(); }, [fetchFeaturedJobs]);

  const handleJobClick  = useCallback((jobId: string) => router.push(`/jobs/${jobId}`), [router]);
  const handlePageChange = useCallback((_: React.ChangeEvent<unknown>, value: number) => {
    setPage(value);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const handleSaveToggle = useCallback(async (jobId: string) => {
    if (savingId) return;
    setSavingId(jobId);
    const isSaved = savedJobIds.has(jobId);
    try {
      if (isSaved) {
        const res = await fetch(`/api/saved-jobs?jobId=${encodeURIComponent(jobId)}`, {
          method: 'DELETE', credentials: 'include',
        });
        if (res.ok) setSavedJobIds((prev) => { const n = new Set(prev); n.delete(jobId); return n; });
      } else {
        const res = await fetch('/api/saved-jobs', {
          method: 'POST', credentials: 'include',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ jobId }),
        });
        if (res.ok) setSavedJobIds((prev) => new Set([...prev, jobId]));
      }
    } finally {
      setSavingId(null);
    }
  }, [savedJobIds, savingId]);

  // ── Featured cards ─────────────────────────────────────────────────────
  const memoizedFeaturedCards = useMemo(() => featuredJobs.slice(0, 4).map((job) => (
    <Grid size={{ xs: 12, sm: 6, md: 3 }} key={job.id}>
      <Card
        sx={{
          bgcolor: 'rgba(255,255,255,0.15)', backdropFilter: 'blur(10px)',
          border: '1px solid rgba(255,255,255,0.2)', borderRadius: 2,
          cursor: 'pointer', transition: 'all 0.3s',
          '&:hover': { transform: 'translateY(-4px)', bgcolor: 'rgba(255,255,255,0.25)' },
        }}
        onClick={() => handleJobClick(job.id)}
      >
        <CardContent sx={{ p: 2 }}>
          <Typography variant="subtitle2" sx={{ fontWeight: 700, color: 'white', mb: 0.5 }}>{job.title}</Typography>
          <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.8)', display: 'block', mb: 1 }}>{job.company}</Typography>
          <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap', mb: 1.5 }}>
            <Chip label={job.location || 'Remote'} size="small" sx={{ bgcolor: 'rgba(255,255,255,0.2)', color: 'white', fontSize: '0.7rem', height: 20 }} />
            <Chip label={job.job_type || 'Full-time'} size="small" sx={{ bgcolor: 'rgba(255,255,255,0.2)', color: 'white', fontSize: '0.7rem', height: 20 }} />
          </Box>
          <Button
            size="small" variant="outlined" fullWidth
            onClick={(e) => { e.stopPropagation(); handleJobClick(job.id); }}
            sx={{ borderColor: 'rgba(255,255,255,0.5)', color: 'white', borderRadius: 1.5, fontSize: '0.72rem', py: 0.3, '&:hover': { borderColor: 'white', bgcolor: 'rgba(255,255,255,0.15)' } }}
          >
            View Details
          </Button>
        </CardContent>
      </Card>
    </Grid>
  )), [featuredJobs, handleJobClick]);

  // ── Job cards grid ─────────────────────────────────────────────────────
  const memoizedJobCards = useMemo(() => jobs.map((job) => (
    <Grid size={{ xs: 12, sm: 6, md: 4 }} key={job.id}>
      <JobCard
        job={job}
        isSaved={savedJobIds.has(job.id)}
        isJobSeeker={isJobSeeker}
        isEmployer={isEmployer}
        onViewDetails={() => handleJobClick(job.id)}
        onSaveToggle={() => handleSaveToggle(job.id)}
      />
    </Grid>
  )), [jobs, savedJobIds, isJobSeeker, isEmployer, handleJobClick, handleSaveToggle]);

  // ── Page body ──────────────────────────────────────────────────────────
  const pageBody = (
    <>
      {/* Featured Jobs Banner */}
      {!searchTerm && !location && !jobType && !experienceLevel && featuredJobs.length > 0 && (
        <Paper sx={{ p: 4, mb: 6, borderRadius: 3, boxShadow: 3, background: 'linear-gradient(135deg, #1B4FDB 0%, #2563EB 100%)', position: 'relative', overflow: 'hidden' }}>
          <Box sx={{ position: 'absolute', top: -50, right: -50, width: 200, height: 200, background: 'rgba(255,255,255,0.1)', borderRadius: '50%' }} />
          <Box sx={{ position: 'absolute', bottom: -30, left: -30, width: 150, height: 150, background: 'rgba(255,255,255,0.1)', borderRadius: '50%' }} />
          <Box sx={{ position: 'relative', zIndex: 1 }}>
            <Typography variant="h5" sx={{ fontWeight: 800, mb: 1, color: 'white' }}>🔥 Featured Opportunities</Typography>
            <Typography variant="body1" sx={{ color: 'rgba(255,255,255,0.9)', mb: 3 }}>Check out these latest positions from top companies</Typography>
            <Grid container spacing={2}>{memoizedFeaturedCards}</Grid>
          </Box>
        </Paper>
      )}

      {/* Page header */}
      <Box sx={{ mb: 4, display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', flexWrap: 'wrap', gap: 2 }}>
        <Box sx={{ display: 'flex', alignItems: 'flex-start', gap: 1.5 }}>
          {/* Back / Home buttons */}
          <Box sx={{ display: 'flex', gap: 0.5, pt: 0.5 }}>
            <Tooltip title="Go back">
              <IconButton
                size="small"
                onClick={() => router.back()}
                sx={{ border: '1px solid #E7E5E4', bgcolor: '#fff', '&:hover': { bgcolor: '#f1f5f9' } }}
              >
                <ArrowBackIcon fontSize="small" sx={{ color: '#44403C' }} />
              </IconButton>
            </Tooltip>
            <Tooltip title="Home">
              <IconButton
                size="small"
                onClick={() => router.push('/dashboard')}
                sx={{ border: '1px solid #E7E5E4', bgcolor: '#fff', '&:hover': { bgcolor: '#f1f5f9' } }}
              >
                <HomeIcon fontSize="small" sx={{ color: '#44403C' }} />
              </IconButton>
            </Tooltip>
          </Box>

          <Box>
            <Typography variant="h4" sx={{ fontWeight: 800, mb: 0.5, color: '#292524' }}>Find Your Dream Job</Typography>
            <Typography variant="body1" color="text.secondary">
              {total > 0 ? `${total} opportunit${total === 1 ? 'y' : 'ies'} available` : 'Discover opportunities that match your skills'}
            </Typography>
          </Box>
        </Box>

        <Box sx={{ display: 'flex', gap: 1, alignItems: 'center', flexWrap: 'wrap' }}>
          {/* AI search toggle — job seekers */}
          {isJobSeeker && (
            <Chip
              label={aiSearch ? '✦ AI search ON' : 'Keyword search'}
              color={aiSearch ? 'primary' : 'default'}
              onClick={() => setAiSearch((v) => !v)}
              sx={{ cursor: 'pointer' }}
            />
          )}
          {/* Post a Job — employers */}
          {isEmployer && (
            <Button
              variant="contained"
              startIcon={<AddCircleOutlineIcon />}
              onClick={() => router.push('/jobs/create')}
              sx={{
                borderRadius: 2, fontWeight: 700,
                background: 'linear-gradient(135deg, #1B4FDB 0%, #2563EB 100%)',
                '&:hover': { background: 'linear-gradient(135deg, #1E40AF 0%, #1E40AF 100%)' },
              }}
            >
              Post a Job
            </Button>
          )}
        </Box>
      </Box>

      {/* Search + filter bar */}
      <Paper sx={{ p: 3, mb: 4, borderRadius: 3, boxShadow: 3 }}>
        <Grid container spacing={2} sx={{ alignItems: 'center' }}>
          <Grid size={{ xs: 12, md: 4 }}>
            <TextField
              fullWidth label="Job title or keyword" value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && fetchJobs(1)}
              slotProps={{ input: { startAdornment: <InputAdornment position="start"><SearchIcon /></InputAdornment> } }}
              sx={{ '& .MuiOutlinedInput-root': { borderRadius: 2 } }}
            />
          </Grid>
          <Grid size={{ xs: 12, sm: 6, md: 3 }}>
            <TextField
              fullWidth label="Location" value={location}
              onChange={(e) => setLocation(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && fetchJobs(1)}
              slotProps={{ input: { startAdornment: <InputAdornment position="start"><LocationOnIcon /></InputAdornment> } }}
              sx={{ '& .MuiOutlinedInput-root': { borderRadius: 2 } }}
            />
          </Grid>
          <Grid size={{ xs: 6, sm: 3, md: 2 }}>
            <FormControl fullWidth>
              <InputLabel>Job Type</InputLabel>
              <Select value={jobType} onChange={(e) => setJobType(e.target.value)} label="Job Type" sx={{ borderRadius: 2 }}>
                <MenuItem value="">All Types</MenuItem>
                <MenuItem value="Full-time">Full-time</MenuItem>
                <MenuItem value="Part-time">Part-time</MenuItem>
                <MenuItem value="Contract">Contract</MenuItem>
                <MenuItem value="Remote">Remote</MenuItem>
              </Select>
            </FormControl>
          </Grid>
          <Grid size={{ xs: 6, sm: 3, md: 2 }}>
            <FormControl fullWidth>
              <InputLabel>Experience</InputLabel>
              <Select value={experienceLevel} onChange={(e) => setExperienceLevel(e.target.value)} label="Experience" sx={{ borderRadius: 2 }}>
                <MenuItem value="">All Levels</MenuItem>
                <MenuItem value="entry">Entry</MenuItem>
                <MenuItem value="mid">Mid</MenuItem>
                <MenuItem value="senior">Senior</MenuItem>
                <MenuItem value="lead">Lead</MenuItem>
              </Select>
            </FormControl>
          </Grid>
          <Grid size={{ xs: 12, md: 1 }}>
            <Box sx={{ display: 'flex', gap: 1 }}>
              <Button
                fullWidth variant="contained"
                onClick={() => fetchJobs(1)}
                sx={{
                  height: 56, borderRadius: 2, fontWeight: 700, minWidth: 0,
                  background: 'linear-gradient(135deg, #1B4FDB 0%, #2563EB 100%)',
                  '&:hover': { background: 'linear-gradient(135deg, #1E40AF 0%, #1E40AF 100%)' },
                }}
              >
                Search
              </Button>
            </Box>
          </Grid>
        </Grid>

        {/* Active filter chips + clear button */}
        {hasActiveFilters && (
          <Box sx={{ mt: 2, display: 'flex', flexWrap: 'wrap', gap: 1, alignItems: 'center' }}>
            <Typography variant="caption" color="text.secondary" sx={{ mr: 0.5 }}>Active filters:</Typography>
            {debouncedSearchTerm && <Chip size="small" label={`"${debouncedSearchTerm}"`} onDelete={() => setSearchTerm('')} />}
            {location          && <Chip size="small" label={`📍 ${location}`}           onDelete={() => setLocation('')} />}
            {jobType           && <Chip size="small" label={jobType}                     onDelete={() => setJobType('')} />}
            {experienceLevel   && <Chip size="small" label={experienceLevel}             onDelete={() => setExperienceLevel('')} />}
            <Button
              size="small" variant="text" startIcon={<FilterListOffIcon />}
              onClick={clearFilters}
              sx={{ ml: 0.5, color: '#ef4444', fontWeight: 600, fontSize: '0.75rem' }}
            >
              Clear all
            </Button>
          </Box>
        )}
      </Paper>

      {error && <Alert severity="error" sx={{ mb: 4 }}>{error}</Alert>}

      {loading ? (
        <Box sx={{ display: 'flex', justifyContent: 'center', py: 12 }}><CircularProgress size={60} /></Box>
      ) : jobs.length === 0 ? (
        <Paper sx={{ p: { xs: 3, sm: 8 }, textAlign: 'center', borderRadius: 3, boxShadow: 3 }}>
          <WorkIcon sx={{ fontSize: 64, color: '#D6D3D1', mb: 3 }} />
          <Typography variant="h6" sx={{ fontWeight: 600, mb: 1 }}>No jobs found</Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 4 }}>
            {hasActiveFilters ? 'Try adjusting your filters.' : 'No jobs posted yet. Check back later.'}
          </Typography>
          {hasActiveFilters && (
            <Button
              variant="outlined" onClick={clearFilters}
              startIcon={<FilterListOffIcon />}
              sx={{ borderRadius: 2, borderColor: '#1B4FDB', color: '#1B4FDB' }}
            >
              Clear Filters
            </Button>
          )}
          {isEmployer && (
            <Button
              variant="contained"
              startIcon={<AddCircleOutlineIcon />}
              onClick={() => router.push('/jobs/create')}
              sx={{ ml: 2, borderRadius: 2, background: 'linear-gradient(135deg, #1B4FDB 0%, #2563EB 100%)' }}
            >
              Post a Job
            </Button>
          )}
        </Paper>
      ) : (
        <>
          <Grid container spacing={3}>{memoizedJobCards}</Grid>

          {/* Pagination */}
          {totalPages > 1 && (
            <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', mt: 6, gap: 1 }}>
              <Pagination
                count={totalPages} page={page} onChange={handlePageChange}
                color="primary" size="large" showFirstButton showLastButton
                sx={{
                  '& .MuiPaginationItem-root': { borderRadius: 2 },
                  '& .Mui-selected': { background: 'linear-gradient(135deg, #1B4FDB 0%, #2563EB 100%)', color: 'white' },
                }}
              />
              <Typography variant="caption" color="text.secondary">
                Page {page} of {totalPages} · {total} total jobs
              </Typography>
            </Box>
          )}
        </>
      )}
    </>
  );

  if (user) return <AppShell maxWidth="lg">{pageBody}</AppShell>;
  return <Container maxWidth="lg" sx={{ py: 6 }}>{pageBody}</Container>;
}
