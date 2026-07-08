'use client';

import { useState, useEffect } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { useRouter } from 'next/navigation';
import {
  Container,
  Box,
  Typography,
  Paper,
  Switch,
  FormControlLabel,
  Button,
  Alert,
  CircularProgress,
  TextField,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Grid,
  MenuItem,
} from '@mui/material';
import SaveIcon from '@mui/icons-material/Save';
import PasswordIcon from '@mui/icons-material/Password';
import NotificationsIcon from '@mui/icons-material/Notifications';
import PrivacyTipIcon from '@mui/icons-material/PrivacyTip';
import DeleteIcon from '@mui/icons-material/Delete';
import PersonIcon from '@mui/icons-material/Person';
import { trackEvent } from '@/lib/analytics/posthog.client';

export default function SettingsPage() {
  const { user, loading: authLoading } = useAuth();
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState('');
  const [error, setError] = useState('');
  
  // Notification Settings
  const [emailNotifications, setEmailNotifications] = useState(true);
  const [pushNotifications, setPushNotifications] = useState(true);
  const [jobAlertFrequency, setJobAlertFrequency] = useState('daily');
  
  // Privacy Settings
  const [anonymousMode, setAnonymousMode] = useState(false);
  const [showProfileInSearch, setShowProfileInSearch] = useState(true);
  
  // Account Settings
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  
  // Delete Account
  const [confirmDelete, setConfirmDelete] = useState('');
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);

  useEffect(() => {
    if (!authLoading && !user) {
      router.push('/login');
    }
    // Load settings from localStorage
    const savedEmailNotif = localStorage.getItem('emailNotifications') !== 'false';
    const savedPushNotif = localStorage.getItem('pushNotifications') !== 'false';
    const savedAnonymous = localStorage.getItem('anonymousMode') === 'true';
    const savedShowProfile = localStorage.getItem('showProfileInSearch') !== 'false';
    const savedFrequency = localStorage.getItem('jobAlertFrequency') || 'daily';
    
    setEmailNotifications(savedEmailNotif);
    setPushNotifications(savedPushNotif);
    setAnonymousMode(savedAnonymous);
    setShowProfileInSearch(savedShowProfile);
    setJobAlertFrequency(savedFrequency);
  }, [user, authLoading]);

  const saveNotificationSettings = async () => {
    setLoading(true);
    localStorage.setItem('emailNotifications', String(emailNotifications));
    localStorage.setItem('pushNotifications', String(pushNotifications));
    localStorage.setItem('jobAlertFrequency', jobAlertFrequency);
    
    try {
      await fetch('/api/user/settings/notifications', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ emailNotifications, pushNotifications, jobAlertFrequency }),
      });
      setSuccess('Notification settings saved!');
      setTimeout(() => setSuccess(''), 3000);
      // Track settings update — never blocks the action
      try {
        trackEvent('settings_updated', { type: 'notifications', emailNotifications, pushNotifications, jobAlertFrequency });
      } catch {}
    } catch (err) {
      setError('Failed to save settings');
    } finally {
      setLoading(false);
    }
  };

  const savePrivacySettings = async () => {
    setLoading(true);
    localStorage.setItem('anonymousMode', String(anonymousMode));
    localStorage.setItem('showProfileInSearch', String(showProfileInSearch));
    
    try {
      await fetch('/api/user/settings/privacy', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ anonymousMode, showProfileInSearch }),
      });
      setSuccess('Privacy settings saved!');
      setTimeout(() => setSuccess(''), 3000);
      // Track settings update — never blocks the action
      try {
        trackEvent('settings_updated', { type: 'privacy', anonymousMode, showProfileInSearch });
      } catch {}
    } catch (err) {
      setError('Failed to save settings');
    } finally {
      setLoading(false);
    }
  };

  const changePassword = async () => {
    if (newPassword !== confirmPassword) {
      setError('Passwords do not match');
      return;
    }
    if (newPassword.length < 6) {
      setError('Password must be at least 6 characters');
      return;
    }
    
    setLoading(true);
    try {
      const response = await fetch('/api/user/change-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ currentPassword, newPassword }),
      });
      
      if (response.ok) {
        setSuccess('Password changed successfully!');
        setCurrentPassword('');
        setNewPassword('');
        setConfirmPassword('');
        setTimeout(() => setSuccess(''), 3000);
      } else {
        const data = await response.json();
        setError(data.error || 'Failed to change password');
      }
    } catch (err) {
      setError('Failed to change password');
    } finally {
      setLoading(false);
    }
  };

  const deleteAccount = async () => {
    if (confirmDelete !== 'DELETE') {
      setError('Please type DELETE to confirm');
      return;
    }
    
    setLoading(true);
    try {
      const response = await fetch('/api/user/gdpr', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ confirm: 'DELETE_MY_ACCOUNT' }),
      });
      
      if (response.ok) {
        localStorage.clear();
        router.push('/login');
      } else {
        const data = await response.json();
        setError(data.error || 'Failed to delete account');
      }
    } catch (err) {
      setError('Failed to delete account');
    } finally {
      setLoading(false);
      setDeleteDialogOpen(false);
    }
  };

  if (authLoading) {
    return (
      <Container>
        <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '60vh' }}>
          <CircularProgress />
        </Box>
      </Container>
    );
  }

  return (
    <Container maxWidth="md" sx={{ py: 4 }}>
      <Typography variant="h4" sx={{ fontWeight: 800, mb: 3 }}>
        Settings
      </Typography>

      {success && (
        <Alert severity="success" sx={{ mb: 3 }} onClose={() => setSuccess('')}>
          {success}
        </Alert>
      )}
      
      {error && (
        <Alert severity="error" sx={{ mb: 3 }} onClose={() => setError('')}>
          {error}
        </Alert>
      )}

      {/* Account Information */}
      <Paper sx={{ p: 4, mb: 3 }}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 3 }}>
          <PersonIcon sx={{ color: '#1B4FDB' }} />
          <Typography variant="h6" sx={{ fontWeight: 600 }}>
            Account Information
          </Typography>
        </Box>
        <Grid container spacing={3}>
          <Grid size={{ xs: 12, md: 6 }}>
            <TextField
              fullWidth
              label="Full Name"
              value={user?.name || ''}
              disabled
            />
          </Grid>
          <Grid size={{ xs: 12, md: 6 }}>
            <TextField
              fullWidth
              label="Email"
              value={user?.email || ''}
              disabled
            />
          </Grid>
          <Grid size={{ xs: 12 }}>
            <TextField
              fullWidth
              label="Role"
              value={user?.role === 'job_seeker' ? 'Job Seeker' : 'Employer'}
              disabled
            />
          </Grid>
        </Grid>
      </Paper>

      {/* Notification Settings */}
      <Paper sx={{ p: 4, mb: 3 }}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 3 }}>
          <NotificationsIcon sx={{ color: '#1B4FDB' }} />
          <Typography variant="h6" sx={{ fontWeight: 600 }}>
            Notification Preferences
          </Typography>
        </Box>
        
        <FormControlLabel
          control={
            <Switch
              checked={emailNotifications}
              onChange={(e) => setEmailNotifications(e.target.checked)}
              color="primary"
            />
          }
          label="Email Notifications"
        />
        <Typography variant="caption" sx={{ color: 'text.secondary', display: 'block', mt: 0.5, mb: 2 }}>
          Receive email alerts for new job matches and application updates
        </Typography>

        <FormControlLabel
          control={
            <Switch
              checked={pushNotifications}
              onChange={(e) => setPushNotifications(e.target.checked)}
              color="primary"
            />
          }
          label="Push Notifications"
        />
        <Typography variant="caption" sx={{ color: 'text.secondary', display: 'block', mt: 0.5, mb: 2 }}>
          Get real-time notifications in your browser
        </Typography>

        <TextField
          fullWidth
          select
          label="Job Alert Frequency"
          value={jobAlertFrequency}
          onChange={(e) => setJobAlertFrequency(e.target.value)}
          margin="normal"
          slotProps={{ select: { native: true } }}
        >
          <option value="instant">Instant (as soon as jobs match)</option>
          <option value="daily">Daily Digest</option>
          <option value="weekly">Weekly Digest</option>
          <option value="off">Off</option>
        </TextField>

        <Button
          variant="contained"
          startIcon={<SaveIcon />}
          onClick={saveNotificationSettings}
          disabled={loading}
          sx={{ mt: 3, bgcolor: '#1B4FDB' }}
        >
          Save Notification Settings
        </Button>
      </Paper>

      {/* Privacy Settings */}
      <Paper sx={{ p: 4, mb: 3 }}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 3 }}>
          <PrivacyTipIcon sx={{ color: '#1B4FDB' }} />
          <Typography variant="h6" sx={{ fontWeight: 600 }}>
            Privacy & Security
          </Typography>
        </Box>

        <FormControlLabel
          control={
            <Switch
              checked={anonymousMode}
              onChange={(e) => setAnonymousMode(e.target.checked)}
              color="primary"
            />
          }
          label="Anonymous Profile Mode"
        />
        <Typography variant="caption" sx={{ color: 'text.secondary', display: 'block', mt: 0.5, mb: 2 }}>
          When enabled, employers won't see your identity until you choose to apply
        </Typography>

        <FormControlLabel
          control={
            <Switch
              checked={showProfileInSearch}
              onChange={(e) => setShowProfileInSearch(e.target.checked)}
              color="primary"
            />
          }
          label="Show profile in employer searches"
        />
        <Typography variant="caption" sx={{ color: 'text.secondary', display: 'block', mt: 0.5, mb: 2 }}>
          Allow employers to find your profile when searching for candidates
        </Typography>

        <Button
          variant="contained"
          startIcon={<SaveIcon />}
          onClick={savePrivacySettings}
          disabled={loading}
          sx={{ mt: 3, bgcolor: '#1B4FDB' }}
        >
          Save Privacy Settings
        </Button>
      </Paper>

      {/* Change Password */}
      <Paper sx={{ p: 4, mb: 3 }}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 3 }}>
          <PasswordIcon sx={{ color: '#1B4FDB' }} />
          <Typography variant="h6" sx={{ fontWeight: 600 }}>
            Change Password
          </Typography>
        </Box>

        <TextField
          fullWidth
          type="password"
          label="Current Password"
          value={currentPassword}
          onChange={(e) => setCurrentPassword(e.target.value)}
          margin="normal"
        />
        <TextField
          fullWidth
          type="password"
          label="New Password"
          value={newPassword}
          onChange={(e) => setNewPassword(e.target.value)}
          margin="normal"
          helperText="Minimum 6 characters"
        />
        <TextField
          fullWidth
          type="password"
          label="Confirm New Password"
          value={confirmPassword}
          onChange={(e) => setConfirmPassword(e.target.value)}
          margin="normal"
        />

        <Button
          variant="contained"
          startIcon={<SaveIcon />}
          onClick={changePassword}
          disabled={loading || !currentPassword || !newPassword}
          sx={{ mt: 3, bgcolor: '#1B4FDB' }}
        >
          Change Password
        </Button>
      </Paper>

      {/* GDPR Data Rights */}
      <Paper sx={{ p: 4, mb: 3 }}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 2 }}>
          <PrivacyTipIcon sx={{ color: '#1B4FDB' }} />
          <Typography variant="h6" sx={{ fontWeight: 600 }}>Data Rights (GDPR)</Typography>
        </Box>
        <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
          Under GDPR, you have the right to access and export all personal data we hold about you.
        </Typography>
        <Button
          variant="outlined"
          onClick={async () => {
            const res = await fetch('/api/user/gdpr', { credentials: 'include' });
            if (res.ok) {
              const blob = await res.blob();
              const url = URL.createObjectURL(blob);
              const a = document.createElement('a');
              a.href = url;
              a.download = 'my-data.json';
              a.click();
            }
          }}
        >
          Export My Data (JSON)
        </Button>
      </Paper>

      {/* Delete Account */}
      <Paper sx={{ p: 4, bgcolor: '#fff5f5' }}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 3 }}>
          <DeleteIcon sx={{ color: '#dc2626' }} />
          <Typography variant="h6" sx={{ fontWeight: 600, color: '#dc2626' }}>
            Danger Zone
          </Typography>
        </Box>

        <Typography variant="body2" sx={{ color: 'text.secondary', mb: 2 }}>
          Once you delete your account, there is no going back. Please be certain.
        </Typography>

        <Button
          variant="outlined"
          color="error"
          startIcon={<DeleteIcon />}
          onClick={() => setDeleteDialogOpen(true)}
        >
          Delete Account
        </Button>
      </Paper>

      {/* Delete Account Dialog */}
      <Dialog open={deleteDialogOpen} onClose={() => setDeleteDialogOpen(false)} maxWidth="sm" fullWidth>
        <DialogTitle>Delete Account</DialogTitle>
        <DialogContent>
          <Typography variant="body2" sx={{ color: 'text.secondary', mb: 2 }}>
            This action cannot be undone. This will permanently delete your account and remove all your data.
          </Typography>
          <Typography variant="body2" sx={{ mb: 2 }}>
            Please type <strong>DELETE</strong> to confirm.
          </Typography>
          <TextField
            fullWidth
            placeholder="DELETE"
            value={confirmDelete}
            onChange={(e) => setConfirmDelete(e.target.value)}
          />        </DialogContent>
        <DialogActions>
          <Button onClick={() => setDeleteDialogOpen(false)}>Cancel</Button>
          <Button onClick={deleteAccount} color="error" variant="contained">
            Permanently Delete Account
          </Button>
        </DialogActions>
      </Dialog>
    </Container>
  );
}
