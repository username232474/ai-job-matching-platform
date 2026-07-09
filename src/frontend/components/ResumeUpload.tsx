'use client';

import { useState } from 'react';
import {
  Box, Button, Typography, Alert, TextField, Card,
  CardContent, IconButton, InputAdornment,
} from '@mui/material';
import LinkIcon from '@mui/icons-material/Link';
import DeleteIcon from '@mui/icons-material/Delete';
import OpenInNewIcon from '@mui/icons-material/OpenInNew';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';

interface ResumeUploadProps {
  currentResumeUrl?: string | null;
  onUploadComplete: (url: string) => void;
  onDelete: () => void;
}

export default function ResumeUpload({ currentResumeUrl, onUploadComplete, onDelete }: ResumeUploadProps) {
  const [url, setUrl] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const handleSave = () => {
    setError('');
    const trimmed = url.trim();
    if (!trimmed) {
      setError('Please enter a resume URL.');
      return;
    }
    // Basic URL validation
    try {
      new URL(trimmed);
    } catch {
      setError('Please enter a valid URL (e.g. https://drive.google.com/...)');
      return;
    }
    onUploadComplete(trimmed);
    setUrl('');
    setSuccess('Resume link saved!');
    setTimeout(() => setSuccess(''), 3000);
  };

  return (
    <Box>
      {/* Current resume */}
      {currentResumeUrl && (
        <Card variant="outlined" sx={{ mb: 2, borderRadius: 2, borderColor: '#bbf7d0', bgcolor: '#f0fdf4' }}>
          <CardContent sx={{ py: 1.5, display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 1 }}>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, overflow: 'hidden' }}>
              <CheckCircleIcon sx={{ color: '#16a34a', flexShrink: 0 }} />
              <Box sx={{ overflow: 'hidden' }}>
                <Typography variant="body2" sx={{ fontWeight: 600, color: '#15803d' }}>Resume linked</Typography>
                <Typography variant="caption" color="text.secondary" sx={{ display: 'block', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                  {currentResumeUrl}
                </Typography>
              </Box>
            </Box>
            <Box sx={{ display: 'flex', gap: 0.5, flexShrink: 0 }}>
              <IconButton size="small" href={currentResumeUrl} target="_blank" rel="noopener noreferrer" title="Open resume">
                <OpenInNewIcon fontSize="small" />
              </IconButton>
              <IconButton size="small" color="error" onClick={onDelete} title="Remove resume link">
                <DeleteIcon fontSize="small" />
              </IconButton>
            </Box>
          </CardContent>
        </Card>
      )}

      {/* URL input */}
      <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
        <TextField
          fullWidth
          size="small"
          placeholder="Paste your resume link (Google Drive, Dropbox, LinkedIn...)"
          value={url}
          onChange={(e) => setUrl(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && handleSave()}
          slotProps={{
            input: {
              startAdornment: (
                <InputAdornment position="start">
                  <LinkIcon fontSize="small" color="action" />
                </InputAdornment>
              ),
            },
          }}
          sx={{ flex: 1, minWidth: 200 }}
        />
        <Button
          variant="contained"
          onClick={handleSave}
          disabled={!url.trim()}
          sx={{ flexShrink: 0, background: 'linear-gradient(135deg, #0369a1, #0284c7)' }}
        >
          Save Link
        </Button>
      </Box>

      <Typography variant="caption" color="text.secondary" sx={{ mt: 0.5, display: 'block' }}>
        Share a link to your resume on Google Drive, Dropbox, OneDrive, or any public URL.
        Make sure the link is set to &quot;Anyone with the link can view&quot;.
      </Typography>

      {error && <Alert severity="error" sx={{ mt: 1, borderRadius: 1 }} onClose={() => setError('')}>{error}</Alert>}
      {success && <Alert severity="success" sx={{ mt: 1, borderRadius: 1 }}>{success}</Alert>}
    </Box>
  );
}
