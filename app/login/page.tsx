'use client';

import { useState, useCallback, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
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
} from '@mui/material';
import WorkIcon from '@mui/icons-material/Work';

export const dynamic = 'force-dynamic';

function LoginForm() {
  const { login, register } = useAuth();
  const searchParams = useSearchParams();
  const [tab, setTab] = useState(() => (searchParams.get('tab') === '1' ? 1 : 0));
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [role, setRole] = useState('job_seeker');
  const [error, setError] = useState('');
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
      await login(email, password);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Login failed');
      setLoading(false);
    }
  }, [email, password, isBlockedDomain, login]);

  const handleRegister = useCallback(async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!name.trim()) { setError('Full name is required'); return; }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) { setError('Please enter a valid email address'); return; }
    if (isBlockedDomain) { setError('Please use a real email address (temporary email services are not accepted)'); return; }
    if (password.length < 6) { setError('Password must be at least 6 characters'); return; }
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
        bgcolor: '#f8fafc',
        py: 4,
      }}
    >
      <Container maxWidth="sm">
        <Paper elevation={3} sx={{ p: 4, borderRadius: 2 }}>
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

          {tab === 0 ? (
            <>
              {error && <Alert severity="error" sx={{ mb: 2 }} onClose={() => setError('')}>{error}</Alert>}
              <form onSubmit={handleLogin}>
                <TextField fullWidth label="Email" type="email" value={email}
                  onChange={(e) => setEmail(e.target.value)} margin="normal" required disabled={loading} autoFocus
                  error={!!emailError} helperText={emailError || ''} />
                <TextField fullWidth label="Password" type="password" value={password}
                  onChange={(e) => setPassword(e.target.value)} margin="normal" required disabled={loading} />
                <Button fullWidth type="submit" variant="contained"
                  disabled={loading || !email || !password || !!emailError}
                  sx={{ mt: 3, mb: 2 }}>
                  {loading ? <CircularProgress size={24} /> : 'Sign In'}
                </Button>
              </form>
              <Box sx={{ mt: 2, textAlign: 'center' }}>
                <Typography variant="body2" color="text.secondary">
                  Don&apos;t have an account?{' '}
                  <Link component="button" underline="hover" onClick={() => handleTabChange(1)}>Sign Up</Link>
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
                  sx={{ mt: 3, mb: 2 }}>
                  {loading ? <CircularProgress size={24} /> : 'Sign Up'}
                </Button>
              </form>
              <Box sx={{ mt: 2, textAlign: 'center' }}>
                <Typography variant="body2" color="text.secondary">
                  Already have an account?{' '}
                  <Link component="button" underline="hover" onClick={() => handleTabChange(0)}>Sign In</Link>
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
