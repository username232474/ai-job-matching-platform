'use client';

import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogContentText,
  DialogActions,
  TextField,
  Button,
  Alert,
} from '@mui/material';

interface Props {
  open: boolean;
  jobTitle: string;
  companyName: string;
  coverLetter: string;
  applying: boolean;
  error: string;
  onClose: () => void;
  onCoverLetterChange: (value: string) => void;
  onSubmit: () => void;
}

export function CoverLetterModal({
  open,
  jobTitle,
  companyName,
  coverLetter,
  applying,
  error,
  onClose,
  onCoverLetterChange,
  onSubmit,
}: Props) {
  return (
    <Dialog open={open} onClose={onClose} maxWidth="sm" fullWidth>
      <DialogTitle>Apply for {jobTitle}</DialogTitle>
      <DialogContent>
        {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}
        <DialogContentText sx={{ mb: 2 }}>
          You are applying to <strong>{companyName}</strong>. Add an optional cover letter below.
        </DialogContentText>
        <TextField
          fullWidth
          multiline
          rows={4}
          label="Cover letter (optional)"
          placeholder="Tell the employer why you're a great fit..."
          value={coverLetter}
          onChange={(e) => onCoverLetterChange(e.target.value)}
        />
      </DialogContent>
      <DialogActions sx={{ p: 2 }}>
        <Button onClick={onClose} disabled={applying}>
          Cancel
        </Button>
        <Button onClick={onSubmit} variant="contained" disabled={applying}>
          {applying ? 'Submitting…' : 'Submit Application'}
        </Button>
      </DialogActions>
    </Dialog>
  );
}
