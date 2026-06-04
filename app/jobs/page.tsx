'use client';

import { useState, useEffect, useCallback, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/contexts/AuthContext';
import { AppShell } from '@/components/layout/AppShell';
import {
  Container, Box, Typography, TextField, Button, Paper, Grid,
  FormControl, InputLabel, Select, MenuItem, Chip, CircularProgress,
  InputAdornment, Card, CardContent, Alert, Pagination,
} from '@mui/material';
import SearchIcon from '@mui/icons-material/Search';
import LocationOnIcon from '@mui/icons-material/LocationOn';
import WorkIcon from '@mui/icons-material/Work';

const PAGE_SIZE = 9;

interface Job {
  id: string; title: string; description: string; location: string;
  salary_min?: number; salary_max?: number; job_type: string;
  experience_level: string; company: string; created_at: string; matchScore?: number;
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
  };
}

const JobCard = ({ job, onClick }: { job: Job; onClick: () => void }) => (
  <Card sx={{ height: '100%', cursor: 'pointer', borderRadius: 3, boxShadow: 2, '&:hover': { transform: 'translateY(-4px)', boxShadow: 6 }, transition: 'all 0.3s' }} onClick={onClick}>
    <CardContent sx={{ p: 3 }}>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 1 }}>
        <Typography variant="h6" sx={{ fontWeight: 700, mb: 1, color: '#1e293b' }}>{job.title}</Typography>
        {job.matchScore != null && job.matchScore > 0 && (
          <Chip label={`${Math.round(job.matchScore)}% match`} size="small" color={job.matchScore >= 70 ? 'success' : 'warning'} />
        )}
      </Box>
      <Typography variant="body2" color="text.secondary" gutterBottom sx={{ mb: 2 }}>{job.company}</Typography>
      <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1, mt: 2 }}>
        <Chip label={job.location || 'Remote'} size="small" variant="outlined" sx={{ borderRadius: 1 }} />
        <Chip label={job.job_type || 'Full-time'} size="small" variant="outlined" sx={{ borderRadius: 1 }} />
        {job.salary_min && <Chip label={`$${job.salary_min.toLocaleString()}+`} size="small" color="primary" sx={{ borderRadius: 1 }} />}
      </Box>
    </CardContent>
  </Card>
);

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
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);

  useEffect(() => {
    const t = setTimeout(() => setDebouncedSearchTerm(searchTerm), 300);
    return () => clearTimeout(t);
  }, [searchTerm]);

  // Reset to page 1 when filters change
  useEffect(() => { setPage(1); }, [debouncedSearchTerm, location, jobType, aiSearch]);

  const isJobSeeker = !!user && (user.role === 'job_seeker' || user.role.toLowerCase().includes('seeker'));

  const fetchJobs = useCallback(async (currentPage: number) => {
    setLoading(true);
    setError(null);
    try {
      const useSemantic = isJobSeeker && aiSearch && debouncedSearchTerm.trim().length > 0;
      if (useSemantic) {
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
      if (debouncedSearchTerm) params.append('search', debouncedSearchTerm);
      if (location) params.append('location', location);
      if (jobType) params.append('jobType', jobType);

      const res = await fetch(`/api/jobs?${params}`);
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
  }, [debouncedSearchTerm, location, jobType, aiSearch, isJobSeeker]);

  const fetchFeaturedJobs = useCallback(async () => {
    try {
      const res = await fetch('/api/jobs?limit=4');
      const data = await res.json();
      if (res.ok) setFeaturedJobs((data.jobs || []).map((j: Record<string, unknown>) => normalizeJob(j)));
    } catch { /* ignore */ }
  }, []);

  useEffect(() => { fetchJobs(page); }, [fetchJobs, page]);
  useEffect(() => { fetchFeaturedJobs(); }, [fetchFeaturedJobs]);

  const handleJobClick = useCallback((jobId: string) => { router.push(`/jobs/${jobId}`); }, [router]);
  const handlePageChange = useCallback((_: React.ChangeEvent<unknown>, value: number) => {
    setPage(value);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const memoizedJobCards = useMemo(() => jobs.map((job) => (
    <Grid size={{ xs: 12, sm: 6, md: 4 }} key={job.id}>
      <JobCard job={job} onClick={() => handleJobClick(job.id)} />
    </Grid>
  )), [jobs, handleJobClick]);

  const memoizedFeaturedCards = useMemo(() => featuredJobs.slice(0, 4).map((job) => (
    <Grid size={{ xs: 12, sm: 6, md: 3 }} key={job.id}>
      <Card sx={{ bgcolor: 'rgba(255,255,255,0.15)', backdropFilter: 'blur(10px)', border: '1px solid rgba(255,255,255,0.2)', borderRadius: 2, cursor: 'pointer', transition: 'all 0.3s', '&:hover': { transform: 'translateY(-4px)', bgcolor: 'rgba(255,255,255,0.25)' } }} onClick={() => handleJobClick(job.id)}>
        <CardContent sx={{ p: 2 }}>
          <Typography variant="subtitle2" sx={{ fontWeight: 700, color: 'white', mb: 1 }}>{job.title}</Typography>
          <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.8)', display: 'block', mb: 1 }}>{job.company}</Typography>
          <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
            <Chip label={job.location || 'Remote'} size="small" sx={{ bgcolor: 'rgba(255,255,255,0.2)', color: 'white', fontSize: '0.7rem', height: 20 }} />
            <Chip label={job.job_type || 'Full-time'} size="small" sx={{ bgcolor: 'rgba(255,255,255,0.2)', color: 'white', fontSize: '0.7rem', height: 20 }} />
          </Box>
        </CardContent>
      </Card>
    </Grid>
  )), [featuredJobs, handleJobClick]);

  const pageBody = (
    <>
      {/* Featured Jobs Banner */}
      {!searchTerm && !location && !jobType && featuredJobs.length > 0 && (
        <Paper sx={{ p: 4, mb: 6, borderRadius: 3, boxShadow: 3, background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)', position: 'relative', overflow: 'hidden' }}>
          <Box sx={{ position: 'absolute', top: -50, right: -50, width: 200, height: 200, background: 'rgba(255,255,255,0.1)', borderRadius: '50%' }} />
          <Box sx={{ position: 'absolute', bottom: -30, left: -30, width: 150, height: 150, background: 'rgba(255,255,255,0.1)', borderRadius: '50%' }} />
          <Box sx={{ position: 'relative', zIndex: 1 }}>
            <Typography variant="h5" sx={{ fontWeight: 800, mb: 2, color: 'white' }}>🔥 Featured Opportunities</Typography>
            <Typography variant="body1" sx={{ color: 'rgba(255,255,255,0.9)', mb: 3 }}>Check out these latest positions from top companies</Typography>
            <Grid container spacing={2}>{memoizedFeaturedCards}</Grid>
          </Box>
        </Paper>
      )}

      <Box sx={{ mb: 4, display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', flexWrap: 'wrap', gap: 2 }}>
        <Box>
          <Typography variant="h4" sx={{ fontWeight: 800, mb: 1, color: '#1e293b' }}>Find Your Dream Job</Typography>
          <Typography variant="body1" color="text.secondary">
            {total > 0 ? `${total} opportunit${total === 1 ? 'y' : 'ies'} available` : 'Discover opportunities that match your skills and career goals'}
          </Typography>
        </Box>
        {isJobSeeker && (
          <Chip label={aiSearch ? '✦ AI search ON' : 'Keyword search'} color={aiSearch ? 'primary' : 'default'} onClick={() => setAiSearch((v) => !v)} sx={{ cursor: 'pointer' }} />
        )}
      </Box>

      <Paper sx={{ p: 4, mb: 6, borderRadius: 3, boxShadow: 3 }}>
        <Grid container spacing={3}>
          <Grid size={{ xs: 12, md: 5 }}>
            <TextField fullWidth label="Job title or keyword" value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)}
              slotProps={{ input: { startAdornment: <InputAdornment position="start"><SearchIcon /></InputAdornment>, sx: { borderRadius: 2 } } }}
              sx={{ '& .MuiOutlinedInput-root': { borderRadius: 2 } }} />
          </Grid>
          <Grid size={{ xs: 12, md: 4 }}>
            <TextField fullWidth label="Location" value={location} onChange={(e) => setLocation(e.target.value)}
              slotProps={{ input: { startAdornment: <InputAdornment position="start"><LocationOnIcon /></InputAdornment>, sx: { borderRadius: 2 } } }}
              sx={{ '& .MuiOutlinedInput-root': { borderRadius: 2 } }} />
          </Grid>
          <Grid size={{ xs: 12, sm: 6, md: 2 }}>
            <FormControl fullWidth>
              <InputLabel>Job Type</InputLabel>
              <Select value={jobType} onChange={(e) => setJobType(e.target.value)} label="Job Type" sx={{ borderRadius: 2 }}>
                <MenuItem value="">All</MenuItem>
                <MenuItem value="Full-time">Full-time</MenuItem>
                <MenuItem value="Part-time">Part-time</MenuItem>
                <MenuItem value="Contract">Contract</MenuItem>
                <MenuItem value="Remote">Remote</MenuItem>
              </Select>
            </FormControl>
          </Grid>
          <Grid size={{ xs: 12, md: 1 }}>
            <Button fullWidth variant="contained" onClick={() => fetchJobs(1)}
              sx={{ height: '56px', borderRadius: 2, background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)', '&:hover': { background: 'linear-gradient(135deg, #5568d3 0%, #653a8a 100%)' } }}>
              Search
            </Button>
          </Grid>
        </Grid>
      </Paper>

      {error && <Alert severity="error" sx={{ mb: 4 }}>{error}</Alert>}

      {loading ? (
        <Box sx={{ display: 'flex', justifyContent: 'center', py: 12 }}><CircularProgress size={60} /></Box>
      ) : jobs.length === 0 ? (
        <Paper sx={{ p: 8, textAlign: 'center', borderRadius: 3, boxShadow: 3 }}>
          <WorkIcon sx={{ fontSize: 64, color: '#cbd5e1', mb: 3 }} />
          <Typography variant="h6" gutterBottom sx={{ fontWeight: 600, mb: 2 }}>No jobs found</Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 4 }}>Try adjusting your search filters or check back later.</Typography>
          <Button variant="outlined" onClick={() => { setSearchTerm(''); setLocation(''); setJobType(''); }} sx={{ borderRadius: 2, borderColor: '#667eea', color: '#667eea' }}>Clear Filters</Button>
        </Paper>
      ) : (
        <>
          <Grid container spacing={3}>{memoizedJobCards}</Grid>

          {/* Pagination */}
          {totalPages > 1 && (
            <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', mt: 6, gap: 1 }}>
              <Pagination
                count={totalPages}
                page={page}
                onChange={handlePageChange}
                color="primary"
                size="large"
                showFirstButton
                showLastButton
                sx={{
                  '& .MuiPaginationItem-root': { borderRadius: 2 },
                  '& .Mui-selected': { background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)', color: 'white' },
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

interface Job {
  id: string;
  title: string;
  description: string;
  location: string;
  salary_min?: number;
  salary_max?: number;
  job_type: string;
  experience_level: string;
  company: string;
  created_at: string;
  matchScore?: number;
}

function normalizeJob(row: Record<string, unknown>): Job {
  return {
    id: String(row.id),
    title: String(row.title ?? ''),
    description: String(row.description ?? ''),
    location: String(row.location ?? ''),
    salary_min:
      row.salary_min != null || row.salaryMin != null
        ? Number(row.salary_min ?? row.salaryMin)
        : undefined,
    salary_max:
      row.salary_max != null || row.salaryMax != null
        ? Number(row.salary_max ?? row.salaryMax)
        : undefined,
    job_type: String(row.job_type ?? row.jobType ?? 'Full-time'),
    experience_level: String(row.experience_level ?? row.experienceLevel ?? ''),
    company: String(row.company ?? row.companyName ?? row.employer_company ?? 'Company'),
    created_at: String(row.created_at ?? row.createdAt ?? ''),
    matchScore: row.matchScore != null ? Number(row.matchScore) : undefined,
  };
}

// Memoized Job Card Component
const JobCard = ({ job, onClick }: { job: Job; onClick: () => void }) => {
  return (
    <Card
      sx={{
        height: '100%',
        cursor: 'pointer',
        borderRadius: 3,
        boxShadow: 2,
        '&:hover': {
          transform: 'translateY(-4px)',
          boxShadow: 6,
        },
        transition: 'all 0.3s',
      }}
      onClick={onClick}
    >
      <CardContent sx={{ p: 3 }}>
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 1 }}>
          <Typography variant="h6" sx={{ fontWeight: 700, mb: 1, color: '#1e293b' }}>
            {job.title}
          </Typography>
          {job.matchScore != null && job.matchScore > 0 && (
            <Chip
              label={`${Math.round(job.matchScore)}% match`}
              size="small"
              color={job.matchScore >= 70 ? 'success' : 'warning'}
            />
          )}
        </Box>
        <Typography variant="body2" color="text.secondary" gutterBottom sx={{ mb: 2 }}>
          {job.company}
        </Typography>
        <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1, mt: 2 }}>
          <Chip
            label={job.location || 'Remote'}
            size="small"
            variant="outlined"
            sx={{ borderRadius: 1 }}
          />
          <Chip
            label={job.job_type || 'Full-time'}
            size="small"
            variant="outlined"
            sx={{ borderRadius: 1 }}
          />
          {job.salary_min && (
            <Chip
              label={`$${job.salary_min.toLocaleString()}+`}
              size="small"
              color="primary"
              sx={{ borderRadius: 1 }}
            />
          )}
        </Box>
      </CardContent>
    </Card>
  );
};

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

  // Debounce search term
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearchTerm(searchTerm);
    }, 300);
    return () => clearTimeout(timer);
  }, [searchTerm]);

  const isJobSeeker =
    !!user &&
    (user.role === 'job_seeker' || user.role.toLowerCase().includes('seeker'));

  const fetchJobs = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const useSemantic =
        isJobSeeker && aiSearch && debouncedSearchTerm.trim().length > 0;

      if (useSemantic) {
        const params = new URLSearchParams({
          q: debouncedSearchTerm.trim(),
          pageSize: '30',
        });
        const response = await fetch(`/api/search/semantic?${params}`, {
          credentials: 'include',
        });
        const data = await response.json();
        if (response.ok) {
          setJobs((data.jobs ?? []).map((j: Record<string, unknown>) => normalizeJob(j)));
          return;
        }
        // Fall back to keyword search if semantic fails (e.g. not logged in)
      }

      const params = new URLSearchParams();
      if (debouncedSearchTerm) params.append('search', debouncedSearchTerm);
      if (location) params.append('location', location);
      if (jobType) params.append('jobType', jobType);
      if (isJobSeeker && aiSearch && debouncedSearchTerm) {
        params.append('semantic', 'true');
      }

      const response = await fetch(`/api/jobs?${params}`);
      const data = await response.json();

      if (response.ok) {
        setJobs((data.jobs || []).map((j: Record<string, unknown>) => normalizeJob(j)));
      } else {
        setError(data.error || 'Failed to fetch jobs');
      }
    } catch (error) {
      console.error('Error fetching jobs:', error);
      setError('An error occurred while fetching jobs');
    } finally {
      setLoading(false);
    }
  }, [debouncedSearchTerm, location, jobType, aiSearch, isJobSeeker]);

  const fetchFeaturedJobs = useCallback(async () => {
    try {
      const response = await fetch('/api/jobs?limit=4');
      const data = await response.json();
      if (response.ok) {
        setFeaturedJobs((data.jobs || []).map((j: Record<string, unknown>) => normalizeJob(j)));
      }
    } catch (error) {
      console.error('Error fetching featured jobs:', error);
    }
  }, []);

  useEffect(() => {
    fetchJobs();
  }, [fetchJobs]);

  useEffect(() => {
    fetchFeaturedJobs();
  }, [fetchFeaturedJobs]);

  const handleJobClick = useCallback((jobId: string) => {
    router.push(`/jobs/${jobId}`);
  }, [router]);

  const memoizedJobCards = useMemo(() => {
    return jobs.map((job) => (
      <Grid size={{ xs: 12, sm: 6, md: 4 }} key={job.id}>
        <JobCard job={job} onClick={() => handleJobClick(job.id)} />
      </Grid>
    ));
  }, [jobs, handleJobClick]);

  const memoizedFeaturedCards = useMemo(() => {
    return featuredJobs.slice(0, 4).map((job) => (
      <Grid size={{ xs: 12, sm: 6, md: 3 }} key={job.id}>
        <Card
          sx={{
            bgcolor: 'rgba(255,255,255,0.15)',
            backdropFilter: 'blur(10px)',
            border: '1px solid rgba(255,255,255,0.2)',
            borderRadius: 2,
            cursor: 'pointer',
            transition: 'all 0.3s',
            '&:hover': {
              transform: 'translateY(-4px)',
              bgcolor: 'rgba(255,255,255,0.25)',
            },
          }}
          onClick={() => handleJobClick(job.id)}
        >
          <CardContent sx={{ p: 2 }}>
            <Typography variant="subtitle2" sx={{ fontWeight: 700, color: 'white', mb: 1 }}>
              {job.title}
            </Typography>
            <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.8)', display: 'block', mb: 1 }}>
              {job.company}
            </Typography>
            <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
              <Chip
                label={job.location || 'Remote'}
                size="small"
                sx={{ bgcolor: 'rgba(255,255,255,0.2)', color: 'white', fontSize: '0.7rem', height: 20 }}
              />
              <Chip
                label={job.job_type || 'Full-time'}
                size="small"
                sx={{ bgcolor: 'rgba(255,255,255,0.2)', color: 'white', fontSize: '0.7rem', height: 20 }}
              />
            </Box>
          </CardContent>
        </Card>
      </Grid>
    ));
  }, [featuredJobs, handleJobClick]);

  const pageBody = (
    <>
      {/* Featured Jobs Banner */}
      {!searchTerm && !location && !jobType && featuredJobs.length > 0 && (
        <Paper sx={{
          p: 4,
          mb: 6,
          borderRadius: 3,
          boxShadow: 3,
          background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
          position: 'relative',
          overflow: 'hidden'
        }}>
          <Box sx={{
            position: 'absolute',
            top: -50,
            right: -50,
            width: 200,
            height: 200,
            background: 'rgba(255,255,255,0.1)',
            borderRadius: '50%',
          }} />
          <Box sx={{
            position: 'absolute',
            bottom: -30,
            left: -30,
            width: 150,
            height: 150,
            background: 'rgba(255,255,255,0.1)',
            borderRadius: '50%',
          }} />
          <Box sx={{ position: 'relative', zIndex: 1 }}>
            <Typography variant="h5" sx={{ fontWeight: 800, mb: 2, color: 'white' }}>
              🔥 Featured Opportunities
            </Typography>
            <Typography variant="body1" sx={{ color: 'rgba(255,255,255,0.9)', mb: 3 }}>
              Check out these latest positions from top companies
            </Typography>
            <Grid container spacing={2}>
              {memoizedFeaturedCards}
            </Grid>
          </Box>
        </Paper>
      )}

      <Box sx={{ mb: 6 }}>
        <Typography variant="h4" sx={{ fontWeight: 800, mb: 2, color: '#1e293b' }}>
          Find Your Dream Job
        </Typography>
        <Typography variant="body1" color="text.secondary">
          Discover opportunities that match your skills and career goals
        </Typography>
        {isJobSeeker && (
          <Chip
            label={aiSearch ? 'AI semantic search ON' : 'Keyword search only'}
            color={aiSearch ? 'primary' : 'default'}
            onClick={() => setAiSearch((v) => !v)}
            sx={{ mt: 2, cursor: 'pointer' }}
          />
        )}
      </Box>

      <Paper sx={{ p: 4, mb: 6, borderRadius: 3, boxShadow: 3 }}>
        <Grid container spacing={3}>
          <Grid size={{ xs: 12, md: 5 }}>
            <TextField
              fullWidth
              label="Job title or keyword"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              slotProps={{
                input: {
                  startAdornment: (
                    <InputAdornment position="start">
                      <SearchIcon />
                    </InputAdornment>
                  ),
                  sx: { borderRadius: 2 },
                },
              }}
              sx={{ '& .MuiOutlinedInput-root': { borderRadius: 2 } }}
            />
          </Grid>
          <Grid size={{ xs: 12, md: 4 }}>
            <TextField
              fullWidth
              label="Location"
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              slotProps={{
                input: {
                  startAdornment: (
                    <InputAdornment position="start">
                      <LocationOnIcon />
                    </InputAdornment>
                  ),
                  sx: { borderRadius: 2 },
                },
              }}
              sx={{ '& .MuiOutlinedInput-root': { borderRadius: 2 } }}
            />
          </Grid>
          <Grid size={{ xs: 12, sm: 6, md: 2 }}>
            <FormControl fullWidth>
              <InputLabel>Job Type</InputLabel>
              <Select
                value={jobType}
                onChange={(e) => setJobType(e.target.value)}
                label="Job Type"
                sx={{ borderRadius: 2 }}
              >
                <MenuItem value="">All</MenuItem>
                <MenuItem value="Full-time">Full-time</MenuItem>
                <MenuItem value="Part-time">Part-time</MenuItem>
                <MenuItem value="Contract">Contract</MenuItem>
                <MenuItem value="Remote">Remote</MenuItem>
              </Select>
            </FormControl>
          </Grid>
          <Grid size={{ xs: 12, md: 1 }}>
            <Button
              fullWidth
              variant="contained"
              onClick={() => fetchJobs()}
              sx={{
                height: '56px',
                borderRadius: 2,
                background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
                '&:hover': {
                  background: 'linear-gradient(135deg, #5568d3 0%, #653a8a 100%)',
                },
              }}
            >
              Search
            </Button>
          </Grid>
        </Grid>
      </Paper>

      {error && (
        <Alert severity="error" sx={{ mb: 4 }}>
          {error}
        </Alert>
      )}

      {loading ? (
        <Box sx={{ display: 'flex', justifyContent: 'center', py: 12 }}>
          <CircularProgress size={60} />
        </Box>
      ) : jobs.length === 0 ? (
        <Paper sx={{ p: 8, textAlign: 'center', borderRadius: 3, boxShadow: 3 }}>
          <WorkIcon sx={{ fontSize: 64, color: '#cbd5e1', mb: 3 }} />
          <Typography variant="h6" gutterBottom sx={{ fontWeight: 600, mb: 2 }}>No jobs found</Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 4 }}>
            Try adjusting your search filters or check back later for new opportunities.
          </Typography>
          <Button
            variant="outlined"
            onClick={() => { setSearchTerm(''); setLocation(''); setJobType(''); }}
            sx={{ borderRadius: 2, borderColor: '#667eea', color: '#667eea' }}
          >
            Clear Filters
          </Button>
        </Paper>
      ) : (
        <Grid container spacing={3}>
          {memoizedJobCards}
        </Grid>
      )}
    </>
  );

  if (user) {
    return <AppShell maxWidth="lg">{pageBody}</AppShell>;
  }

  return (
    <Container maxWidth="lg" sx={{ py: 6 }}>
      {pageBody}
    </Container>
  );
}
