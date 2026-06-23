'use client';

import { useState, useEffect, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import {
  Box, Container, Paper, Typography, TextField,
  Button, Alert, CircularProgress,
} from '@mui/material';
import AutoAwesomeIcon from '@mui/icons-material/AutoAwesome';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import LockResetIcon from '@mui/icons-material/LockReset';

function ResetPasswordForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const token = searchParams.get('token');

  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [loading, setLoading] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!token) setError('Invalid reset link. Please request a new one.');
  }, [token]);

  const mismatch = confirm.length > 0 && password !== confirm;
  const weak = password.length > 0 && password.length < 8;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token) return;
    if (password !== confirm) { setError('Passwords do not match'); return; }
    if (password.length < 8) { setError('Password must be at least 8 characters'); return; }

    setLoading(true);
    setError('');
    try {
      const res = await fetch('/api/auth/reset-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token, newPassword: password }),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setDone(true);
        setTimeout(() => router.push('/login'), 3000);
      } else {
        setError(data.error || 'Failed to reset password.');
      }
    } catch {
      setError('Network error. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Box sx={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', bgcolor: '#f8fafc', py: 4 }}>
      <Container maxWidth="sm">
        <Paper elevation={3} sx={{ p: 4, borderRadius: 3 }}>
          <Box sx={{ textAlign: 'center', mb: 4 }}>
            <AutoAwesomeIcon sx={{ fontSize: 40, color: '#4f46e5', mb: 1.5 }} />
            <Typography variant="h5" sx={{ fontWeight: 800, color: '#0f172a' }}>TalentIQ</Typography>
            <Typography variant="body2" color="text.secondary">AI Employment Intelligence</Typography>
          </Box>

          {done ? (
            <Box sx={{ textAlign: 'center', py: 2 }}>
              <CheckCircleIcon sx={{ fontSize: 64, color: 'success.main', mb: 2 }} />
              <Typography variant="h6" sx={{ fontWeight: 700, mb: 1 }}>Password updated!</Typography>
              <Typography color="text.secondary" sx={{ mb: 3 }}>
                Your password has been changed. Redirecting to login...
              </Typography>
              <CircularProgress size={24} />
            </Box>
          ) : (
            <>
              <Box sx={{ textAlign: 'center', mb: 3 }}>
                <LockResetIcon sx={{ fontSize: 40, color: '#4f46e5', mb: 1 }} />
                <Typography variant="h6" sx={{ fontWeight: 700 }}>Set a new password</Typography>
                <Typography variant="body2" color="text.secondary">Must be at least 8 characters.</Typography>
              </Box>

              {error && <Alert severity="error" sx={{ mb: 2 }} onClose={() => setError('')}>{error}</Alert>}

              <form onSubmit={handleSubmit}>
                <TextField
                  fullWidth label="New password" type="password"
                  value={password} onChange={(e) => setPassword(e.target.value)}
                  required autoFocus disabled={loading || !token}
                  error={weak} helperText={weak ? 'At least 8 characters' : ''}
                  sx={{ mb: 2 }}
                />
                <TextField
                  fullWidth label="Confirm password" type="password"
                  value={confirm} onChange={(e) => setConfirm(e.target.value)}
                  required disabled={loading || !token}
                  error={mismatch} helperText={mismatch ? 'Passwords do not match' : ''}
                  sx={{ mb: 3 }}
                />
                <Button
                  fullWidth type="submit" variant="contained"
                  disabled={loading || !token || !password || !confirm || mismatch || weak}
                  sx={{ py: 1.4, fontWeight: 600, background: 'linear-gradient(135deg, #4f46e5, #7c3aed)' }}
                >
                  {loading ? <CircularProgress size={22} color="inherit" /> : 'Update password'}
                </Button>
              </form>
              <Button
                fullWidth variant="text"
                onClick={() => router.push('/login')}
                sx={{ mt: 1.5, color: '#64748b' }}
              >
                Back to login
              </Button>
            </>
          )}
        </Paper>
      </Container>
    </Box>
  );
}

export default function ResetPasswordPage() {
  return (
    <Suspense fallback={<Box sx={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><CircularProgress /></Box>}>
      <ResetPasswordForm />
    </Suspense>
  );
}
