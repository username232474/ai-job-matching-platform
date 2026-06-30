'use client';

import React, { Suspense, useState, useEffect, useCallback } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import {
  Container,
  Box,
  Typography,
  Button,
  Paper,
  CircularProgress,
  Alert,
} from '@mui/material';
import MarkEmailReadIcon from '@mui/icons-material/MarkEmailRead';
import CheckCircleOutlineIcon from '@mui/icons-material/CheckCircleOutlined';
import RefreshIcon from '@mui/icons-material/Refresh';
import { useAuth } from '@/contexts/AuthContext';

function VerifyEmailContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { user } = useAuth();

  const [status, setStatus] = useState<'pending' | 'verifying' | 'verified' | 'error'>('pending');
  const [resending, setResending] = useState(false);
  const [resendCooldown, setResendCooldown] = useState(0);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  // Handle ?token= in URL — user clicked link from email
  useEffect(() => {
    const token = searchParams.get('token');
    if (!token) return;

    setStatus('verifying');
    fetch(`/api/auth/verify-email?token=${token}`)
      .then((r) => r.json())
      .then(async (data) => {
        if (data.success) {
          setStatus('verified');
          setMessage('Your email is verified. Redirecting...');
          await fetch('/api/auth/refresh', { method: 'POST' }).catch(() => {});
          setTimeout(() => router.push('/onboarding'), 2000);
        } else {
          setStatus('error');
          setError(data.error || 'Invalid or expired link. Please request a new one.');
        }
      })
      .catch(() => {
        setStatus('error');
        setError('Something went wrong. Please try again.');
      });
  }, [searchParams, router]);

  // Cooldown timer for resend button
  useEffect(() => {
    if (resendCooldown <= 0) return;
    const t = setTimeout(() => setResendCooldown((c) => c - 1), 1000);
    return () => clearTimeout(t);
  }, [resendCooldown]);

  const handleResend = useCallback(async () => {
    setResending(true);
    setError('');
    setMessage('');
    try {
      const res = await fetch('/api/auth/verify-email', { method: 'POST' });
      const data = await res.json();
      if (res.ok && data.success) {
        setMessage('Verification email sent! Check your inbox.');
        setResendCooldown(60); // 60s cooldown
      } else {
        setError(data.error || 'Failed to send email. Try again.');
      }
    } catch {
      setError('Network error. Please try again.');
    } finally {
      setResending(false);
    }
  }, []);

  // Already verified — redirect
  if (status === 'verifying') {
    return (
      <Container maxWidth="sm" sx={{ py: 10, textAlign: 'center' }}>
        <CircularProgress size={48} />
        <Typography sx={{ mt: 2, color: '#475569' }}>Verifying your email...</Typography>
      </Container>
    );
  }

  if (status === 'verified') {
    return (
      <Container maxWidth="sm" sx={{ py: 8 }}>
        <Paper elevation={0} sx={{ p: 5, textAlign: 'center', border: '1px solid #e2e8f0', borderRadius: 3 }}>
          <CheckCircleOutlineIcon sx={{ fontSize: 72, color: 'success.main', mb: 2 }} />
          <Typography variant="h4" sx={{ fontWeight: 800, mb: 1 }}>Email Verified!</Typography>
          <Typography color="text.secondary" sx={{ mb: 3 }}>
            Your account is now active. Setting up your profile...
          </Typography>
          <CircularProgress size={24} />
        </Paper>
      </Container>
    );
  }

  return (
    <Container maxWidth="sm" sx={{ py: 8 }}>
      <Paper
        elevation={0}
        sx={{
          p: { xs: 3, sm: 5 },
          textAlign: 'center',
          border: '1px solid #e2e8f0',
          borderRadius: 3,
        }}
      >
        {/* Brand header */}
        <Box
          sx={{
            background: 'linear-gradient(135deg, #4f46e5, #7c3aed)',
            mx: -5,
            mt: -5,
            mb: 4,
            p: 3,
            borderRadius: '12px 12px 0 0',
          }}
        >
          <Typography variant="h6" sx={{ color: 'white', fontWeight: 800 }}>TalentIQ</Typography>
          <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.75)' }}>AI Employment Intelligence</Typography>
        </Box>

        {status === 'error' ? (
          <>
            <MarkEmailReadIcon sx={{ fontSize: 64, color: '#ef4444', mb: 2 }} />
            <Typography variant="h5" sx={{ fontWeight: 700, mb: 1 }}>Link Expired</Typography>
            <Typography color="text.secondary" sx={{ mb: 3 }}>
              This verification link has expired or already been used. Request a new one below.
            </Typography>
          </>
        ) : (
          <>
            <MarkEmailReadIcon sx={{ fontSize: 64, color: '#4f46e5', mb: 2 }} />
            <Typography variant="h5" sx={{ fontWeight: 700, mb: 1 }}>Check your inbox</Typography>
            <Typography color="text.secondary" sx={{ mb: 1 }}>
              We sent a verification link to:
            </Typography>
            <Typography sx={{ fontWeight: 700, color: '#0f172a', mb: 3 }}>
              {user?.email ?? 'your email address'}
            </Typography>
            <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
              Click the link in the email to verify your account. Check your spam folder if you don't see it.
            </Typography>
          </>
        )}

        {error && <Alert severity="error" sx={{ mb: 2, textAlign: 'left' }}>{error}</Alert>}
        {message && <Alert severity="success" sx={{ mb: 2, textAlign: 'left' }}>{message}</Alert>}

        <Button
          variant="contained"
          fullWidth
          onClick={handleResend}
          disabled={resending || resendCooldown > 0}
          startIcon={resending ? <CircularProgress size={18} color="inherit" /> : <RefreshIcon />}
          sx={{ py: 1.4, fontWeight: 600, background: 'linear-gradient(135deg, #4f46e5, #7c3aed)' }}
        >
          {resending
            ? 'Sending...'
            : resendCooldown > 0
            ? `Resend in ${resendCooldown}s`
            : 'Resend verification email'}
        </Button>

        <Button
          variant="text"
          fullWidth
          onClick={() => router.push('/login')}
          sx={{ mt: 1.5, color: '#64748b' }}
        >
          Back to login
        </Button>
      </Paper>
    </Container>
  );
}

export default function VerifyEmailPage() {
  return (
    <Suspense fallback={
      <Container maxWidth="sm" sx={{ py: 10, textAlign: 'center' }}>
        <CircularProgress size={48} />
      </Container>
    }>
      <VerifyEmailContent />
    </Suspense>
  );
}
