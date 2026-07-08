'use client';

import { useState, useEffect } from 'react';
import { Button } from '@mui/material';
import { CoverLetterModal } from './CoverLetterModal';
import { trackEvent } from '@/lib/analytics/posthog.client';

interface Props {
  jobId: string;
  jobTitle: string;
  companyName: string;
  initialApplied?: boolean;
  initialApplicationId?: string | null;
  onApplied?: (applicationId: string) => void;
}

export function ApplyButton({
  jobId,
  jobTitle,
  companyName,
  initialApplied = false,
  initialApplicationId = null,
  onApplied,
}: Props) {
  const [applied, setApplied] = useState(initialApplied);
  const [, setApplicationId] = useState<string | null>(initialApplicationId);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [coverLetter, setCoverLetter] = useState('');
  const [applying, setApplying] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    setApplied(initialApplied);
    setApplicationId(initialApplicationId);
  }, [initialApplied, initialApplicationId]);

  const handleOpen = () => {
    setError('');
    setDialogOpen(true);
  };

  const handleSubmit = async () => {
    setApplying(true);
    setError('');
    
    try {
      const response = await fetch('/api/applications', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ jobId, coverLetter: coverLetter || undefined }),
      });
      
      const data = await response.json();
      
      if (!response.ok) {
        throw new Error(data.error || 'Failed to apply');
      }
      
      setApplied(true);
      setApplicationId(data.application?.id || data.applicationId);
      setDialogOpen(false);
      setCoverLetter('');
      onApplied?.(data.application?.id || data.applicationId);

      // Track job application event — wrapped in try/catch to never block the action
      try {
        trackEvent('job_applied', { jobId, jobTitle, companyName });
      } catch {}
      
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to apply');
    } finally {
      setApplying(false);
    }
  };

  return (
    <>
      <Button
        variant="contained"
        color={applied ? 'success' : 'primary'}
        disabled={applied}
        onClick={handleOpen}
        size="large"
      >
        {applied ? 'Applied ✓' : 'Apply Now'}
      </Button>

      <CoverLetterModal
        open={dialogOpen && !applied}
        jobTitle={jobTitle}
        companyName={companyName}
        coverLetter={coverLetter}
        applying={applying}
        error={error}
        onClose={() => setDialogOpen(false)}
        onCoverLetterChange={setCoverLetter}
        onSubmit={handleSubmit}
      />
    </>
  );
}

export async function loadAppliedState(jobId: string) {
  try {
    const response = await fetch(`/api/applications?jobId=${jobId}`);
    const data = await response.json();
    return {
      applied: data.applied || false,
      applicationId: data.applicationId || null,
    };
  } catch {
    return { applied: false, applicationId: null };
  }
}