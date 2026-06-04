'use client';

import { useEffect, useState } from 'react';
import { useRouter, useParams } from 'next/navigation';
import { Typography, Alert, CircularProgress, Box, Button } from '@mui/material';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import { useAuth } from '@/contexts/AuthContext';
import { AppShell } from '@/components/layout/AppShell';
import { JobForm, type JobFormValues, type SkillInput } from '@/components/jobs/JobForm';
import {
  fetchJobById,
  jobToFormValues,
  jobSkillsToInput,
  updateJob,
} from '@frontend/lib/api/jobs';

export default function EditJobPage() {
  const { user, loading: authLoading } = useAuth();
  const router = useRouter();
  const params = useParams();
  const jobId = String(params.jobId);

  const [initialValues, setInitialValues] = useState<JobFormValues | null>(null);
  const [initialSkills, setInitialSkills] = useState<SkillInput[] | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!authLoading && !user) router.push('/login');
  }, [user, authLoading, router]);

  useEffect(() => {
    if (!user) return;
    fetchJobById(jobId)
      .then((job) => {
        if (!job) {
          setError('Job not found');
          return;
        }
        setInitialValues(jobToFormValues(job));
        setInitialSkills(jobSkillsToInput(job));
      })
      .catch(() => setError('Failed to load job'))
      .finally(() => setLoading(false));
  }, [user, jobId]);

  if (authLoading || !user) return null;

  const role = user.role.toUpperCase();
  if (!role.includes('EMPLOYER') && !role.includes('ADMIN')) {
    return (
      <AppShell>
        <Alert severity="warning">Only employers can edit jobs.</Alert>
      </AppShell>
    );
  }

  const handleSubmit = async (values: JobFormValues, skills: SkillInput[]) => {
    setError('');
    setSubmitting(true);
    try {
      const job = await updateJob(jobId, values, skills);
      router.push(`/jobs/${job.id}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update job');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AppShell maxWidth="md">
      <Button
        startIcon={<ArrowBackIcon />}
        onClick={() => router.push('/employer/jobs')}
        sx={{ mb: 2 }}
      >
        Back to manage jobs
      </Button>
      <Typography variant="h4" gutterBottom>
        Edit job listing
      </Typography>

      {loading ? (
        <Box sx={{ textAlign: 'center', py: 8 }}>
          <CircularProgress />
        </Box>
      ) : initialValues && initialSkills ? (
        <JobForm
          mode="edit"
          initialValues={initialValues}
          initialSkills={initialSkills}
          error={error}
          submitting={submitting}
          onSubmit={handleSubmit}
          onCancel={() => router.push('/employer/jobs')}
        />
      ) : (
        <Alert severity="error">{error || 'Job not found'}</Alert>
      )}
    </AppShell>
  );
}
