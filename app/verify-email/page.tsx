'use client';

import React, { useState, useEffect } from 'react';
import { Container, Box, Typography, Button, Paper, CircularProgress, Alert } from '@mui/material';
import MarkEmailReadIcon from '@mui/icons-material/MarkEmailRead';
import CheckCircleOutlineIcon from '@mui/icons-material/CheckCircleOutlined';
import { AppShell } from '@/components/layout/AppShell';

export default function VerifyEmailPage() {
  const [loading, setLoading] = useState(true);
  const [verified, setVerified] = useState(false);
  const [actionLoading, setActionLoading] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const checkStatus = async () => {
    try {
      const res = await fetch('/api/auth/verify-email');
      const data = await res.json();
      if (res.ok) {
        setVerified(data.verified);
      } else {
        setError(data.error || 'Failed to check status');
      }
    } catch {
      setError('Network error checking status');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    checkStatus();
  }, []);

  const handleVerify = async () => {
    setActionLoading(true);
    setError('');
    setMessage('');
    try {
      const res = await fetch('/api/auth/verify-email', { method: 'POST' });
      const data = await res.json();
      if (res.ok && data.success) {
        setVerified(true);
        setMessage(data.message);
      } else {
        setError(data.error || 'Verification failed');
      }
    } catch {
      setError('Network error verifying email');
    } finally {
      setActionLoading(false);
    }
  };

  if (loading) {
    return (
      <AppShell>
        <Box sx={{ display: 'flex', justifyContent: 'center', py: 8 }}>
          <CircularProgress />
        </Box>
      </AppShell>
    );
  }

  return (
    <AppShell>
      <Container maxWidth="sm">
        <Paper
          elevation={0}
          sx={{
            p: 5,
            mt: 4,
            textAlign: 'center',
            border: '1px solid',
            borderColor: 'divider',
            borderRadius: 3,
            background: 'linear-gradient(135deg, #ffffff 0%, #f8fafc 100%)',
          }}
        >
          {verified ? (
            <Box>
              <CheckCircleOutlineIcon sx={{ fontSize: 72, color: 'success.main', mb: 2 }} />
              <Typography variant="h4" gutterBottom sx={{ fontWeight: 800 }}>
                Email Verified!
              </Typography>
              <Typography variant="body1" color="text.secondary" sx={{ mb: 4 }}>
                Thank you for verifying your email address. Your account is now fully active, unlocking unlimited access to matches, resume insights, and analytical details.
              </Typography>
              {message && <Alert severity="success" sx={{ mb: 3 }}>{message}</Alert>}
              <Button variant="contained" size="large" href="/dashboard" fullWidth>
                Go to Dashboard
              </Button>
            </Box>
          ) : (
            <Box>
              <MarkEmailReadIcon sx={{ fontSize: 72, color: 'primary.main', mb: 2 }} />
              <Typography variant="h4" gutterBottom sx={{ fontWeight: 800 }}>
                Verify Your Email
              </Typography>
              <Typography variant="body1" color="text.secondary" sx={{ mb: 4 }}>
                A verification link is required to secure your account. For this enterprise internship simulation, you can instantly complete the verification below.
              </Typography>

              {error && <Alert severity="error" sx={{ mb: 3 }}>{error}</Alert>}

              <Button
                variant="contained"
                size="large"
                onClick={handleVerify}
                disabled={actionLoading}
                startIcon={actionLoading && <CircularProgress size={20} color="inherit" />}
                fullWidth
                sx={{ py: 1.5, fontSize: '1rem' }}
              >
                {actionLoading ? 'Verifying...' : 'Simulate Verification Token'}
              </Button>
            </Box>
          )}
        </Paper>
      </Container>
    </AppShell>
  );
}
