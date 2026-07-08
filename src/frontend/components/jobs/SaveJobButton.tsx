'use client';

import { useState, useEffect } from 'react';
import { Button } from '@mui/material';
import BookmarkIcon from '@mui/icons-material/Bookmark';
import BookmarkBorderIcon from '@mui/icons-material/BookmarkBorder';
import { trackEvent } from '@/lib/analytics/posthog.client';

export function SaveJobButton({ jobId }: { jobId: string }) {
  const [saved, setSaved] = useState(false);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    let cancelled = false;
    fetch('/api/saved-jobs', { credentials: 'include' })
      .then((res) => (res.ok ? res.json() : { jobs: [] }))
      .then((data) => {
        if (!cancelled) {
          const ids = (data.jobs ?? data.savedJobs ?? []).map((j: { id?: string; jobId?: string }) =>
            String(j.jobId ?? j.id)
          );
          setSaved(ids.includes(jobId));
        }
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [jobId]);

  const toggle = async () => {
    setLoading(true);
    try {
      if (saved) {
        const res = await fetch(`/api/saved-jobs?jobId=${encodeURIComponent(jobId)}`, {
          method: 'DELETE',
          credentials: 'include',
        });
        if (res.ok) setSaved(false);
      } else {
        const res = await fetch('/api/saved-jobs', {
          method: 'POST',
          credentials: 'include',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ jobId }),
        });
        if (res.ok) {
          setSaved(true);
          // Track job saved event — never blocks the action
          try {
            trackEvent('job_saved', { jobId });
          } catch {}
        }
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <Button
      fullWidth
      variant="outlined"
      disabled={loading}
      onClick={toggle}
      startIcon={saved ? <BookmarkIcon /> : <BookmarkBorderIcon />}
      sx={{ mt: 1, borderRadius: 2 }}
    >
      {saved ? 'Saved' : 'Save job'}
    </Button>
  );
}
