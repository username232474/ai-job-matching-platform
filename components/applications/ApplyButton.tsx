'use client';

import { useState, useEffect } from 'react';
import { Button } from '@mui/material';
import { checkIfApplied, submitApplication } from '@frontend/lib/api/applications';
import { CoverLetterModal } from './CoverLetterModal';

interface Props {
  jobId: string;
  jobTitle: string;
  companyName: string;
  /** Initial applied state from parent (optional). */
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
  const [applicationId, setApplicationId] = useState<string | null>(initialApplicationId);

  useEffect(() => {
    setApplied(initialApplied);
    setApplicationId(initialApplicationId);
  }, [initialApplied, initialApplicationId]);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [coverLetter, setCoverLetter] = useState('');
  const [applying, setApplying] = useState(false);
  const [error, setError] = useState('');

  const handleOpen = () => {
    setError('');
    setDialogOpen(true);
  };

  const handleSubmit = async () => {
    setApplying(true);
    setError('');
    try {
      const app = await submitApplication(jobId, coverLetter || undefined);
      setApplied(true);
      setApplicationId(app.id);
      setDialogOpen(false);
      setCoverLetter('');
      onApplied?.(app.id);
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

/** Call on mount from parent to sync applied state. */
export async function loadAppliedState(jobId: string) {
  return checkIfApplied(jobId);
}
