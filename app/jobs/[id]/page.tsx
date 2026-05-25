'use client';

import { useEffect, useState, useCallback } from 'react';
import { useRouter, useParams } from 'next/navigation';
import {
  Typography,
  Box,
  Paper,
  Chip,
  Button,
  Grid,
  CircularProgress,
  Alert,
  Divider,
} from '@mui/material';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import PeopleIcon from '@mui/icons-material/People';
import { useAuth } from '@/contexts/AuthContext';
import { AppShell } from '@/components/layout/AppShell';
import { ApplyButton, loadAppliedState } from '@/components/applications/ApplyButton';
import { fetchJobById } from '@/lib/api/jobs';
import { fetchApplication } from '@/lib/api/applications';
import { ApplicationStatus } from '@/components/applications/ApplicationStatus';
import type { Job, ApplicationStatus as Status } from '@/lib/types/jobs';

export default function JobDetailPage() {
  const { user, loading: authLoading } = useAuth();
  const router = useRouter();
  const params = useParams();
  const id = String(params.id);

  const [job, setJob] = useState<Job | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [applied, setApplied] = useState(false);
  const [applicationId, setApplicationId] = useState<string | null>(null);
  const [applicationStatus, setApplicationStatus] = useState<Status | null>(null);
  const [isJobOwner, setIsJobOwner] = useState(false);

  const loadJob = useCallback(async () => {
    if (!user || !id) return;
    setLoading(true);
    setLoadError('');
    try {
      const j = await fetchJobById(id);
      if (!j) {
        setLoadError('Job not found');
        return;
      }
      setJob(j);

      const isSeeker = user.role.toUpperCase().includes('SEEKER');
      const isEmp =
        user.role.toUpperCase().includes('EMPLOYER') ||
        user.role.toUpperCase().includes('ADMIN');

      if (isSeeker) {
        const state = await loadAppliedState(id);
        setApplied(state.applied);
        setApplicationId(state.applicationId);
        if (state.applicationId) {
          try {
            const app = await fetchApplication(state.applicationId);
            setApplicationStatus(app.status);
          } catch {
            /* non-critical */
          }
        }
      }

      if (isEmp && j.employerId) {
        const res = await fetch('/api/profile', { credentials: 'include' });
        if (res.ok) {
          const profileData = await res.json();
          setIsJobOwner(profileData.profile?.id === j.employerId);
        }
      }
    } catch {
      setLoadError('Failed to load job');
    } finally {
      setLoading(false);
    }
  }, [user, id]);

  useEffect(() => {
    if (!authLoading && !user) router.push('/login');
  }, [user, authLoading, router]);

  useEffect(() => {
    if (user) loadJob();
  }, [user, loadJob]);

  if (authLoading || !user) return null;

  if (loading) {
    return (
      <AppShell>
        <Box sx={{ textAlign: 'center', py: 8 }}>
          <CircularProgress />
        </Box>
      </AppShell>
    );
  }

  if (!job) {
    return (
      <AppShell>
        <Alert severity="error">{loadError || 'Job not found'}</Alert>
        <Button startIcon={<ArrowBackIcon />} onClick={() => router.push('/jobs')} sx={{ mt: 2 }}>
          Back to jobs
        </Button>
      </AppShell>
    );
  }

  const isSeeker = user.role.toUpperCase().includes('SEEKER');

  return (
    <AppShell maxWidth="lg">
      <Button startIcon={<ArrowBackIcon />} onClick={() => router.push('/jobs')} sx={{ mb: 2 }}>
        Back to jobs
      </Button>

      <Paper sx={{ p: 3 }}>
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 2, mb: 2 }}>
          <Box>
            <Typography variant="h4" gutterBottom>
              {job.title}
            </Typography>
            <Typography variant="h6" color="primary" gutterBottom>
              {job.companyName}
            </Typography>
          </Box>

          {isSeeker && (
            <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 1 }}>
              <ApplyButton
                jobId={id}
                jobTitle={job.title}
                companyName={job.companyName}
                initialApplied={applied}
                initialApplicationId={applicationId}
                onApplied={(appId) => {
                  setApplied(true);
                  setApplicationId(appId);
                  setApplicationStatus('applied');
                }}
              />
              {applied && applicationStatus && (
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                  <ApplicationStatus status={applicationStatus} />
                  <Button size="small" onClick={() => router.push('/applications')}>
                    Track application
                  </Button>
                </Box>
              )}
            </Box>
          )}

          {isJobOwner && (
            <Button
              variant="outlined"
              startIcon={<PeopleIcon />}
              onClick={() => router.push(`/employer/applications/${id}`)}
            >
              View applicants
            </Button>
          )}
        </Box>

        <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
          {job.location} · {job.jobType} · {job.experienceLevel}
        </Typography>

        {job.salaryMin != null && (
          <Typography variant="body1" sx={{ mb: 2 }}>
            {job.salaryMin.toLocaleString()} – {job.salaryMax?.toLocaleString()} ETB
          </Typography>
        )}

        {job.applicationDeadline && (
          <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
            Apply by: {new Date(job.applicationDeadline).toLocaleDateString()}
          </Typography>
        )}

        <Divider sx={{ my: 2 }} />

        <Typography variant="body1" sx={{ whiteSpace: 'pre-wrap', mb: 2 }}>
          {job.description}
        </Typography>

        <Typography variant="subtitle2" gutterBottom>
          Required skills
        </Typography>
        <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1 }}>
          {job.skills.map((s) => (
            <Chip
              key={s.id}
              label={`${s.name} (${s.importance})`}
              color={s.importance === 'must-have' ? 'primary' : 'default'}
              variant="outlined"
            />
          ))}
        </Box>
      </Paper>
    </AppShell>
  );
}
