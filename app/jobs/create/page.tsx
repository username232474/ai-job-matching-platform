'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Typography, Alert } from '@mui/material';
import { useAuth } from '@/contexts/AuthContext';
import { AppShell } from '@/components/layout/AppShell';
import { JobForm, type JobFormValues, type SkillInput } from '@/components/jobs/JobForm';
import { createJob } from '@/lib/api/jobs';

const EMPTY_FORM: JobFormValues = {
  title: '',
  companyName: '',
  description: '',
  location: '',
  salaryMin: '',
  salaryMax: '',
  jobType: 'full-time',
  experienceLevel: 'mid',
  applicationDeadline: '',
};

const EMPTY_SKILLS: SkillInput[] = [{ name: '', importance: 'must-have' }];

export default function CreateJobPage() {
  const { user, loading: authLoading } = useAuth();
  const router = useRouter();
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  if (authLoading) return null;
  const role = user?.role?.toUpperCase() ?? '';
  if (!user || (!role.includes('EMPLOYER') && !role.includes('ADMIN'))) {
    return (
      <AppShell>
        <Alert severity="warning">Only employers can post jobs.</Alert>
      </AppShell>
    );
  }

  const handleSubmit = async (values: JobFormValues, skills: SkillInput[]) => {
    setError('');
    setSubmitting(true);
    try {
      const job = await createJob(values, skills);
      router.push(`/jobs/${job.id}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create job');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AppShell maxWidth="md">
      <Typography variant="h4" gutterBottom>
        Post a new job
      </Typography>
      <JobForm
        mode="create"
        initialValues={EMPTY_FORM}
        initialSkills={EMPTY_SKILLS}
        error={error}
        submitting={submitting}
        onSubmit={handleSubmit}
        onCancel={() => router.push('/employer/jobs')}
      />
    </AppShell>
  );
}
