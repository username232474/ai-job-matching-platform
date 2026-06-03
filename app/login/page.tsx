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

  const handleLogin = useCallback(async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      await login(email, password);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Login failed');
      setLoading(false);
    }
  }, [email, password, login]);

  const handleRegister = useCallback(async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      await register(name, email, password, role);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Registration failed');
      setLoading(false);
    }
  }, [name, email, password, role, register]);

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
                <TextField fullWidth label="Email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} margin="normal" required disabled={loading} autoFocus />
                <TextField fullWidth label="Password" type="password" value={password} onChange={(e) => setPassword(e.target.value)} margin="normal" required disabled={loading} />
                <Button fullWidth type="submit" variant="contained" disabled={loading} sx={{ mt: 3, mb: 2 }}>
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
                <TextField fullWidth label="Full Name" value={name} onChange={(e) => setName(e.target.value)} margin="normal" required disabled={loading} autoFocus />
                <TextField fullWidth label="Email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} margin="normal" required disabled={loading} />
                <FormControl fullWidth margin="normal" required disabled={loading}>
                  <InputLabel>I am a</InputLabel>
                  <Select value={role} label="I am a" onChange={(e) => setRole(e.target.value)}>
                    <MenuItem value="job_seeker">Job Seeker</MenuItem>
                    <MenuItem value="employer">Employer</MenuItem>
                  </Select>
                </FormControl>
                <TextField fullWidth label="Password" type="password" value={password} onChange={(e) => setPassword(e.target.value)} margin="normal" required disabled={loading} />
                <Button fullWidth type="submit" variant="contained" disabled={loading} sx={{ mt: 3, mb: 2 }}>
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
