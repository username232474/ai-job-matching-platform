'use client';

import { useState, useCallback, Suspense } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import { useAuth } from '@/contexts/AuthContext';
import {
  Container,
  Box,
  TextField,
  Button,
  Typography,
  Paper,
  Alert,
  CircularProgress,
  Link,
  MenuItem,
  Select,
  InputLabel,
  FormControl,
  Divider,
} from '@mui/material';
import WorkIcon from '@mui/icons-material/Work';
import GoogleIcon from '@mui/icons-material/Google';

export const dynamic = 'force-dynamic';

function LoginForm() {
  const { login, register } = useAuth();
  const searchParams = useSearchParams();
  const router = useRouter();
  const [tab, setTab] = useState(() => (searchParams.get('tab') === '1' ? 1 : 0));
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [role, setRole] = useState('job_seeker');
  const [error, setError] = useState(() => {
    const e = searchParams.get('error');
    const msg = searchParams.get('message');
    if (e === 'google_not_configured') {
      return 'Google sign-in needs GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET in .env.local. See GOOGLE_OAUTH_SETUP.md or use email/password.';
    }
    if (e === 'google_denied') return 'Google sign-in was cancelled.';
    if (e === 'google_token_failed') {
      const details = msg || 'unknown error';
      if (details.toLowerCase().includes('redirect') || details.toLowerCase().includes('uri') || details.toLowerCase().includes('mismatch')) {
        return `Google sign-in blocked: redirect URI mismatch. In Google Cloud Console → OAuth credentials, add "http://localhost:3000/api/auth/google/callback" as an Authorized Redirect URI, then try again.`;
      }
      return `Google sign-in failed: ${details}`;
    }
    if (e === 'google_failed') return `Google sign-in failed: ${msg || 'Please try again.'}`;
    if (e === 'google_no_email') return 'Google did not provide an email address. Please use email/password login.';
    return '';
  });

  // Show an info banner when the user was redirected here due to session expiry
  const sessionExpiredMessage =
    searchParams.get('reason') === 'session_expired'
      ? 'Your session has expired. Please sign in again.'
      : null;

  const [loading, setLoading] = useState(false);

  const emailValid = !email || /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email);
  const passwordShort = tab === 1 && password.length > 0 && password.length < 6;

  // Detect obviously fake/temporary domains
  const BLOCKED_DOMAINS = ['test.com', 'fake.com', 'example.com', 'mailinator.com', 'guerrillamail.com', 'tempmail.com', 'throwaway.email', 'yopmail.com', 'sharklasers.com', 'maildrop.cc'];
  const emailDomain = email.split('@')[1]?.toLowerCase() ?? '';
  const isBlockedDomain = BLOCKED_DOMAINS.includes(emailDomain);
  const emailError = email
    ? !emailValid ? 'Enter a valid email address'
    : isBlockedDomain ? 'Please use a real email address'
    : ''
    : '';

  const handleLogin = useCallback(async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) { setError('Please enter a valid email address'); return; }
    if (isBlockedDomain) { setError('Please use a real email address'); return; }
    setLoading(true);
    setError('');
    try {
      // Capture any stored redirect path before login() navigates
      const pendingRedirect =
        typeof window !== 'undefined' ? localStorage.getItem('redirect_after_login') : null;
      await login(email, password);
      // If there is a stored redirect (from session expiry), honour it and clear the key
      if (pendingRedirect) {
        localStorage.removeItem('redirect_after_login');
        router.push(pendingRedirect);
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Login failed');
      setLoading(false);
    }
  }, [email, password, isBlockedDomain, login, router]);

  const handleRegister = useCallback(async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!name.trim()) { setError('Full name is required'); return; }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) { setError('Please enter a valid email address'); return; }
    if (isBlockedDomain) { setError('Please use a real email address (temporary email services are not accepted)'); return; }
    if (password.length < 8) { setError('Password must be at least 8 characters'); return; }
    if (!/[A-Z]/.test(password)) { setError('Password must contain at least one uppercase letter'); return; }
    if (!/[0-9]/.test(password)) { setError('Password must contain at least one number'); return; }
    if (!/[^A-Za-z0-9]/.test(password)) { setError('Password must contain at least one special character (e.g. !@#$%)'); return; }
    setLoading(true);
    setError('');
    try {
      await register(name, email, password, role);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Registration failed');
      setLoading(false);
    }
  }, [name, email, password, role, isBlockedDomain, register]);

  const handleTabChange = useCallback((newTab: number) => {
    setTab(newTab);
    setError('');
  }, []);

  return (
    <Box
      sx={{
        minHeight: '100vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        bgcolor: '#FAFAF9',
        py: 4,
      }}
    >
      <Container maxWidth="sm">
        <Paper elevation={3} sx={{ p: { xs: 2, sm: 4 }, borderRadius: 2 }}>
          <Box sx={{ textAlign: 'center', mb: 4 }}>
            <WorkIcon sx={{ fontSize: 48, color: 'primary.main', mb: 2 }} />
            <Typography variant="h4" sx={{ fontWeight: 800, mb: 0.5 }}>
              TalentIQ
            </Typography>
            <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mb: 1 }}>
              AI Employment Intelligence
            </Typography>
            <Typography variant="body1" color="text.secondary">
              {tab === 0 ? 'Sign in to your account' : 'Create your account'}
            </Typography>
          </Box>

          {sessionExpiredMessage && (
            <Alert severity="warning" sx={{ mb: 2 }}>
              {sessionExpiredMessage}
            </Alert>
          )}

          {tab === 0 ? (
            <>
              {error && <Alert severity="error" sx={{ mb: 2 }} onClose={() => setError('')}>{error}</Alert>}
              <form onSubmit={handleLogin}>
                <TextField fullWidth label="Email" type="email" value={email}
                  onChange={(e) => setEmail(e.target.value)} margin="normal" required disabled={loading} autoFocus
                  error={!!emailError} helperText={emailError || ''} />
                <TextField fullWidth label="Password" type="password" value={password}
                  onChange={(e) => setPassword(e.target.value)} margin="normal" required disabled={loading} />
                <Box sx={{ textAlign: 'right', mt: 0.5 }}>
                  <Link
                    component="button"
                    type="button"
                    underline="hover"
                    onClick={() => router.push('/forgot-password')}
                    sx={{ fontSize: 13, color: '#1B4FDB' }}
                  >
                    Forgot password?
                  </Link>
                </Box>
                <Button fullWidth type="submit" variant="contained"
                  disabled={loading || !email || !password || !!emailError}
                  sx={{ mt: 2, mb: 2, py: 1.3, background: 'linear-gradient(135deg, #1B4FDB, #2563EB)', fontWeight: 600 }}>
                  {loading ? <CircularProgress size={24} color="inherit" /> : 'Sign In'}
                </Button>
              </form>

              <Divider sx={{ my: 2 }}>
                <Typography variant="caption" color="text.secondary">or</Typography>
              </Divider>

              <Button
                fullWidth
                variant="outlined"
                startIcon={<GoogleIcon />}
                onClick={() => window.location.href = '/api/auth/google'}
                sx={{
                  py: 1.3,
                  borderColor: '#E7E5E4',
                  color: '#374151',
                  fontWeight: 600,
                  '&:hover': { borderColor: '#1B4FDB', bgcolor: '#f5f3ff' },
                }}
              >
                Continue with Google
              </Button>

              <Box sx={{ mt: 2.5, textAlign: 'center' }}>
                <Typography variant="body2" color="text.secondary">
                  Don&apos;t have an account?{' '}
                  <Link component="button" underline="hover" onClick={() => handleTabChange(1)} sx={{ color: '#1B4FDB', fontWeight: 600 }}>Sign Up</Link>
                </Typography>
              </Box>
            </>
          ) : (
            <>
              {error && <Alert severity="error" sx={{ mb: 2 }} onClose={() => setError('')}>{error}</Alert>}
              <form onSubmit={handleRegister}>
                <TextField fullWidth label="Full Name" value={name}
                  onChange={(e) => setName(e.target.value)} margin="normal" required disabled={loading} autoFocus
                  error={!name.trim() && name.length > 0} helperText={!name.trim() && name.length > 0 ? 'Name is required' : ''} />
                <TextField fullWidth label="Email" type="email" value={email}
                  onChange={(e) => setEmail(e.target.value)} margin="normal" required disabled={loading}
                  error={!!emailError} helperText={emailError || ''} />
                <FormControl fullWidth margin="normal" required disabled={loading}>
                  <InputLabel>I am a</InputLabel>
                  <Select value={role} label="I am a" onChange={(e) => setRole(e.target.value)}>
                    <MenuItem value="job_seeker">Job Seeker</MenuItem>
                    <MenuItem value="employer">Employer</MenuItem>
                  </Select>
                </FormControl>
                <TextField fullWidth label="Password" type="password" value={password}
                  onChange={(e) => setPassword(e.target.value)} margin="normal" required disabled={loading}
                  error={passwordShort} helperText={passwordShort ? 'Password must be at least 6 characters' : 'Minimum 6 characters'} />
                <Button fullWidth type="submit" variant="contained"
                  disabled={loading || !name.trim() || !!emailError || !email || password.length < 6}
                  sx={{ mt: 3, mb: 2, py: 1.3, background: 'linear-gradient(135deg, #1B4FDB, #2563EB)', fontWeight: 600 }}>
                  {loading ? <CircularProgress size={24} color="inherit" /> : 'Sign Up'}
                </Button>
              </form>

              <Divider sx={{ my: 2 }}>
                <Typography variant="caption" color="text.secondary">or</Typography>
              </Divider>

              <Button
                fullWidth
                variant="outlined"
                startIcon={<GoogleIcon />}
                onClick={() => window.location.href = '/api/auth/google'}
                sx={{
                  py: 1.3,
                  borderColor: '#E7E5E4',
                  color: '#374151',
                  fontWeight: 600,
                  '&:hover': { borderColor: '#1B4FDB', bgcolor: '#f5f3ff' },
                }}
              >
                Continue with Google
              </Button>

              <Box sx={{ mt: 2.5, textAlign: 'center' }}>
                <Typography variant="body2" color="text.secondary">
                  Already have an account?{' '}
                  <Link component="button" underline="hover" onClick={() => handleTabChange(0)} sx={{ color: '#1B4FDB', fontWeight: 600 }}>Sign In</Link>
                </Typography>
              </Box>
            </>
          )}
        </Paper>
      </Container>
    </Box>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={<Box sx={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><CircularProgress /></Box>}>
      <LoginForm />
    </Suspense>
  );
}
