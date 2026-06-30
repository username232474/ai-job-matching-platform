'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  Box, Container, Paper, Typography, TextField,
  Button, Alert, CircularProgress,
} from '@mui/material';
import AutoAwesomeIcon from '@mui/icons-material/AutoAwesome';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import EmailIcon from '@mui/icons-material/Email';

export default function ForgotPasswordPage() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) return;
    setLoading(true);
    setError('');
    try {
      const res = await fetch('/api/auth/forgot-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email }),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setSent(true);
      } else {
        setError(data.error || 'Failed to send reset email. Try again.');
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
          {/* Header */}
          <Box sx={{ textAlign: 'center', mb: 4 }}>
            <AutoAwesomeIcon sx={{ fontSize: 40, color: '#0369a1', mb: 1.5 }} />
            <Typography variant="h5" sx={{ fontWeight: 800, color: '#0f172a' }}>TalentIQ</Typography>
            <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>AI Employment Intelligence</Typography>
            <Typography variant="h6" sx={{ fontWeight: 700 }}>Reset your password</Typography>
            <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
              Enter your email and we'll send you a reset link.
            </Typography>
          </Box>

          {sent ? (
            <Box sx={{ textAlign: 'center' }}>
              <EmailIcon sx={{ fontSize: 56, color: '#0369a1', mb: 2 }} />
              <Typography variant="h6" sx={{ fontWeight: 700, mb: 1 }}>Check your inbox</Typography>
              <Typography color="text.secondary" sx={{ mb: 1 }}>
                We sent a password reset link to:
              </Typography>
              <Typography sx={{ fontWeight: 700, color: '#0f172a', mb: 3 }}>{email}</Typography>
              <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
                Click the link in the email. It expires in 1 hour. Check spam if you don't see it.
              </Typography>
              <Button variant="outlined" fullWidth onClick={() => router.push('/login')}>
                Back to login
              </Button>
            </Box>
          ) : (
            <>
              {error && <Alert severity="error" sx={{ mb: 2 }} onClose={() => setError('')}>{error}</Alert>}
              <form onSubmit={handleSubmit}>
                <TextField
                  fullWidth
                  label="Email address"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  autoFocus
                  disabled={loading}
                  sx={{ mb: 2 }}
                />
                <Button
                  fullWidth
                  type="submit"
                  variant="contained"
                  disabled={loading || !email.trim()}
                  sx={{ py: 1.4, fontWeight: 600, background: 'linear-gradient(135deg, #0369a1, #0284c7)' }}
                >
                  {loading ? <CircularProgress size={22} color="inherit" /> : 'Send reset link'}
                </Button>
              </form>
              <Button
                fullWidth
                variant="text"
                startIcon={<ArrowBackIcon />}
                onClick={() => router.push('/login')}
                sx={{ mt: 2, color: '#64748b' }}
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
