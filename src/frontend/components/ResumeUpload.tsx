'use client';

import { useState } from 'react';
import {
  Box,
  Button,
  Typography,
  Alert,
  LinearProgress,
  Card,
  CardContent,
  IconButton,
} from '@mui/material';
import CloudUploadIcon from '@mui/icons-material/CloudUpload';
import DeleteIcon from '@mui/icons-material/Delete';
import PictureAsPdfIcon from '@mui/icons-material/PictureAsPdf';

// Task 9.3 — allowed types and max size enforced on the client too
const ALLOWED_TYPES = [
  'application/pdf',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
];
const ALLOWED_EXTENSIONS = ['pdf', 'doc', 'docx'];
const MAX_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB

interface ResumeUploadProps {
  currentResumeUrl?: string | null;
  onUploadComplete: (url: string) => void;
  onDelete: () => void;
}

export default function ResumeUpload({ currentResumeUrl, onUploadComplete, onDelete }: ResumeUploadProps) {
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const handleFileUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    // Task 9.3 — Client-side validation for file type and size
    const ext = file.name.split('.').pop()?.toLowerCase() ?? '';
    if (!ALLOWED_TYPES.includes(file.type) || !ALLOWED_EXTENSIONS.includes(ext)) {
      setError('Invalid file type. Only PDF and DOCX files are allowed.');
      return;
    }

    if (file.size > MAX_SIZE_BYTES) {
      setError('File size must be less than 5 MB.');
      return;
    }

    setUploading(true);
    setError('');
    setSuccess('');
    
    const formData = new FormData();
    formData.append('resume', file);

    try {
      const response = await fetch('/api/profile/resume', {
        method: 'POST',
        body: formData,
      });

      const data = await response.json();

      if (response.ok) {
        const resumeUrl = data.resumeUrl ?? data.url;
        if (!resumeUrl) {
          throw new Error('Upload succeeded but no resume URL was returned.');
        }
        setSuccess('Resume uploaded successfully!');
        onUploadComplete(resumeUrl);
        setTimeout(() => setSuccess(''), 3000);
      } else if (response.status === 503) {
        setError(
          data.detail ??
          data.error ??
          'Resume upload is not available yet. You can still complete your profile by adding skills and experience manually.'
        );
      } else {
        // Task 9.2 — Other server errors: show the message from the server
        setError(data.error || 'Upload failed. Please try again.');
      }
    } catch {
      setError('Network error. Please try again.');
    } finally {
      setUploading(false);
      // Reset the file input so the same file can be re-selected after an error
      event.target.value = '';
    }
  };

  return (
    <Card sx={{ mb: 3 }}>
      <CardContent>
        <Typography variant="h6" gutterBottom>
          Resume / CV
        </Typography>
        
        {error && (
          <Alert severity="error" sx={{ mb: 2 }} onClose={() => setError('')}>
            {error}
          </Alert>
        )}
        
        {success && (
          <Alert severity="success" sx={{ mb: 2 }} onClose={() => setSuccess('')}>
            {success}
          </Alert>
        )}

        {currentResumeUrl ? (
          <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', p: 2, bgcolor: '#f5f5f5', borderRadius: 1 }}>
            <Box sx={{ display: 'flex', alignItems: 'center' }}>
              <PictureAsPdfIcon sx={{ color: '#d32f2f', mr: 1 }} />
              <Box>
                <Typography variant="body2">Current Resume</Typography>
                <Typography variant="caption" sx={{ color: 'text.secondary' }}>
                  Click to view or download
                </Typography>
              </Box>
            </Box>
            <Box>
              <Button size="small" href={currentResumeUrl} target="_blank" sx={{ mr: 1 }}>
                View
              </Button>
              <IconButton size="small" color="error" onClick={onDelete}>
                <DeleteIcon />
              </IconButton>
            </Box>
          </Box>
        ) : (
          <Box
            sx={{
              border: '2px dashed #ccc',
              borderRadius: 2,
              p: 3,
              textAlign: 'center',
              cursor: 'pointer',
              '&:hover': { borderColor: '#1976d2', bgcolor: '#f5f5f5' }
            }}
          >
            <input
              type="file"
              accept=".pdf,.doc,.docx"
              onChange={handleFileUpload}
              style={{ display: 'none' }}
              id="resume-upload"
              disabled={uploading}
            />
            <label htmlFor="resume-upload">
              <Button component="span" startIcon={<CloudUploadIcon />} disabled={uploading}>
                {uploading ? 'Uploading...' : 'Upload Resume (PDF or DOCX)'}
              </Button>
            </label>
            {uploading && <LinearProgress sx={{ mt: 2 }} />}
            <Typography variant="caption" sx={{ color: 'text.secondary', display: 'block', mt: 1 }}>
              Accepted formats: PDF, DOCX. Max file size: 5 MB.
            </Typography>
          </Box>
        )}
      </CardContent>
    </Card>
  );
}
