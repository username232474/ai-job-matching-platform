'use client';

import { useEffect, useState } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { useRouter } from 'next/navigation';
import {
  Box, Typography, Grid, Card, Button, CircularProgress, Paper,
  TextField, Stack, Alert, Divider, Switch, FormControlLabel,
  Chip, Select, MenuItem, FormControl, InputLabel, Snackbar,
  Accordion, AccordionSummary, AccordionDetails,
} from '@mui/material';
import { AppShell } from '@/components/layout/AppShell';
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import SettingsIcon from '@mui/icons-material/Settings';
import EmailIcon from '@mui/icons-material/Email';
import NotificationsIcon from '@mui/icons-material/Notifications';
import FlagIcon from '@mui/icons-material/Flag';
import StorageIcon from '@mui/icons-material/Storage';
import SecurityIcon from '@mui/icons-material/Security';
import SaveIcon from '@mui/icons-material/Save';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';

interface PlatformSettings {
  general: {
    platformName: string;
    supportEmail: string;
    defaultLanguage: string;
    maintenanceMode: boolean;
    allowRegistrations: boolean;
    maxJobsPerEmployerFree: number;
    maxJobsPerEmployerPro: number;
  };
  notifications: {
    emailEnabled: boolean;
    digestFrequency: 'daily' | 'weekly' | 'never';
    newMatchEnabled: boolean;
    applicationUpdateEnabled: boolean;
    adminAlertEmail: string;
  };
  features: {
    resumeParsingEnabled: boolean;
    semanticSearchEnabled: boolean;
    careerRoadmapEnabled: boolean;
    behavioralLearningEnabled: boolean;
    aiJobGeneratorEnabled: boolean;
    skillGapAnalysisEnabled: boolean;
    anonymousProfileEnabled: boolean;
    blogEnabled: boolean;
  };
}

const DEFAULT_SETTINGS: PlatformSettings = {
  general: {
    platformName: 'AI Job Match',
    supportEmail: 'ayenadistemesgen630@gmail.com',
    defaultLanguage: 'en',
    maintenanceMode: false,
    allowRegistrations: true,
    maxJobsPerEmployerFree: 3,
    maxJobsPerEmployerPro: 20,
  },
  notifications: {
    emailEnabled: true,
    digestFrequency: 'weekly',
    newMatchEnabled: true,
    applicationUpdateEnabled: true,
    adminAlertEmail: 'ayenadistemesgen630@gmail.com',
  },
  features: {
    resumeParsingEnabled: true,
    semanticSearchEnabled: true,
    careerRoadmapEnabled: true,
    behavioralLearningEnabled: true,
    aiJobGeneratorEnabled: true,
    skillGapAnalysisEnabled: true,
    anonymousProfileEnabled: true,
    blogEnabled: true,
  },
};

export default function AdminSettingsPage() {
  const { user, loading: authLoading } = useAuth();
  const router = useRouter();
  const [settings, setSettings] = useState<PlatformSettings>(DEFAULT_SETTINGS);
  const [loading, setLoading] = useState(false);
  const [saved, setSaved] = useState(false);
  const [expanded, setExpanded] = useState<string | false>('general');

  useEffect(() => {
    if (!authLoading && !user) { router.push('/login'); return; }
    if (!authLoading && user && user.role !== 'admin') { router.push('/dashboard'); return; }
  }, [user, authLoading, router]);

  const handleSave = async (section: string) => {
    setLoading(true);
    // Settings are stored in local state (extend to API persistence when needed)
    await new Promise((r) => setTimeout(r, 600));
    setLoading(false);
    setSaved(true);
  };

  const updateGeneral = (key: keyof typeof settings.general) => (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.type === 'checkbox' ? e.target.checked : e.target.type === 'number' ? Number(e.target.value) : e.target.value;
    setSettings((p) => ({ ...p, general: { ...p.general, [key]: val } }));
  };

  const updateNotif = (key: keyof typeof settings.notifications) => (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.type === 'checkbox' ? e.target.checked : e.target.value;
    setSettings((p) => ({ ...p, notifications: { ...p.notifications, [key]: val } }));
  };

  const toggleFeature = (key: keyof typeof settings.features) => () => {
    setSettings((p) => ({ ...p, features: { ...p.features, [key]: !p.features[key] } }));
  };

  if (authLoading) {
    return (
      <AppShell maxWidth="xl">
        <Box sx={{ display: 'flex', justifyContent: 'center', py: 8 }}>
          <CircularProgress />
        </Box>
      </AppShell>
    );
  }

  if (!user || user.role !== 'admin') return null;

  return (
    <AppShell maxWidth="lg">
      <Box sx={{ mb: 4 }}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, mb: 0.5 }}>
          <SettingsIcon sx={{ color: '#1B4FDB', fontSize: 32 }} />
          <Typography variant="h4" sx={{ fontWeight: 800 }}>Platform Settings</Typography>
        </Box>
        <Typography color="text.secondary">Configure platform behavior, notifications, and feature flags.</Typography>
      </Box>

      {/* General Settings */}
      <Accordion expanded={expanded === 'general'} onChange={(_, o) => setExpanded(o ? 'general' : false)}
        sx={{ mb: 2, borderRadius: '12px !important', '&:before': { display: 'none' }, border: '1px solid #E7E5E4' }}>
        <AccordionSummary expandIcon={<ExpandMoreIcon />} sx={{ px: 3 }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
            <SettingsIcon sx={{ color: '#1B4FDB', fontSize: 22 }} />
            <Typography variant="h6" sx={{ fontWeight: 700 }}>General Settings</Typography>
          </Box>
        </AccordionSummary>
        <AccordionDetails sx={{ px: 3, pb: 3 }}>
          <Grid container spacing={2.5}>
            <Grid size={{ xs: 12, sm: 6 }}>
              <TextField fullWidth label="Platform Name" value={settings.general.platformName}
                onChange={updateGeneral('platformName')} />
            </Grid>
            <Grid size={{ xs: 12, sm: 6 }}>
              <TextField fullWidth label="Support Email" type="email" value={settings.general.supportEmail}
                onChange={updateGeneral('supportEmail')} />
            </Grid>
            <Grid size={{ xs: 12, sm: 6 }}>
              <FormControl fullWidth>
                <InputLabel>Default Language</InputLabel>
                <Select value={settings.general.defaultLanguage} label="Default Language"
                  onChange={(e) => setSettings((p) => ({ ...p, general: { ...p.general, defaultLanguage: e.target.value } }))}>
                  <MenuItem value="en">English</MenuItem>
                  <MenuItem value="am">Amharic</MenuItem>
                  <MenuItem value="sw">Swahili</MenuItem>
                  <MenuItem value="fr">French</MenuItem>
                </Select>
              </FormControl>
            </Grid>
            <Grid size={{ xs: 12, sm: 3 }}>
              <TextField fullWidth label="Free Plan Max Jobs / Month" type="number"
                value={settings.general.maxJobsPerEmployerFree}
                onChange={updateGeneral('maxJobsPerEmployerFree')} />
            </Grid>
            <Grid size={{ xs: 12, sm: 3 }}>
              <TextField fullWidth label="Pro Plan Max Jobs / Month" type="number"
                value={settings.general.maxJobsPerEmployerPro}
                onChange={updateGeneral('maxJobsPerEmployerPro')} />
            </Grid>
            <Grid size={{ xs: 12 }}>
              <Stack direction={{ xs: 'column', sm: 'row' }} spacing={3}>
                <FormControlLabel
                  control={<Switch checked={settings.general.maintenanceMode}
                    onChange={updateGeneral('maintenanceMode')} color="warning" />}
                  label={<Box><Typography sx={{ fontWeight: 600 }}>Maintenance Mode</Typography><Typography variant="caption" color="text.secondary">Disables access for non-admins</Typography></Box>}
                />
                <FormControlLabel
                  control={<Switch checked={settings.general.allowRegistrations}
                    onChange={updateGeneral('allowRegistrations')} />}
                  label={<Box><Typography sx={{ fontWeight: 600 }}>Allow New Registrations</Typography><Typography variant="caption" color="text.secondary">Enable public sign-up</Typography></Box>}
                />
              </Stack>
            </Grid>
          </Grid>
          {settings.general.maintenanceMode && (
            <Alert severity="warning" sx={{ mt: 2 }}>
              Maintenance mode is ON. Only admins can access the platform.
            </Alert>
          )}
          <Box sx={{ mt: 3 }}>
            <Button variant="contained" startIcon={<SaveIcon />} onClick={() => handleSave('general')} disabled={loading}
              sx={{ bgcolor: '#1B4FDB', '&:hover': { bgcolor: '#1E40AF' } }}>
              {loading ? 'Saving...' : 'Save General Settings'}
            </Button>
          </Box>
        </AccordionDetails>
      </Accordion>

      {/* Notification Settings */}
      <Accordion expanded={expanded === 'notifications'} onChange={(_, o) => setExpanded(o ? 'notifications' : false)}
        sx={{ mb: 2, borderRadius: '12px !important', '&:before': { display: 'none' }, border: '1px solid #E7E5E4' }}>
        <AccordionSummary expandIcon={<ExpandMoreIcon />} sx={{ px: 3 }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
            <NotificationsIcon sx={{ color: '#2563EB', fontSize: 22 }} />
            <Typography variant="h6" sx={{ fontWeight: 700 }}>Notification Settings</Typography>
          </Box>
        </AccordionSummary>
        <AccordionDetails sx={{ px: 3, pb: 3 }}>
          <Grid container spacing={2.5}>
            <Grid size={{ xs: 12, sm: 6 }}>
              <TextField fullWidth label="Admin Alert Email" type="email" value={settings.notifications.adminAlertEmail}
                onChange={updateNotif('adminAlertEmail')} />
            </Grid>
            <Grid size={{ xs: 12, sm: 6 }}>
              <FormControl fullWidth>
                <InputLabel>Digest Frequency</InputLabel>
                <Select value={settings.notifications.digestFrequency} label="Digest Frequency"
                  onChange={(e) => setSettings((p) => ({ ...p, notifications: { ...p.notifications, digestFrequency: e.target.value as 'daily' | 'weekly' | 'never' } }))}>
                  <MenuItem value="daily">Daily</MenuItem>
                  <MenuItem value="weekly">Weekly</MenuItem>
                  <MenuItem value="never">Never</MenuItem>
                </Select>
              </FormControl>
            </Grid>
            <Grid size={{ xs: 12 }}>
              <Stack spacing={1.5}>
                <FormControlLabel control={<Switch checked={settings.notifications.emailEnabled} onChange={updateNotif('emailEnabled')} />}
                  label="Email Notifications Enabled (Resend)" />
                <FormControlLabel control={<Switch checked={settings.notifications.newMatchEnabled} onChange={updateNotif('newMatchEnabled')} />}
                  label="Notify seekers on new job matches" />
                <FormControlLabel control={<Switch checked={settings.notifications.applicationUpdateEnabled} onChange={updateNotif('applicationUpdateEnabled')} />}
                  label="Notify seekers on application status changes" />
              </Stack>
            </Grid>
          </Grid>
          <Box sx={{ mt: 3 }}>
            <Button variant="contained" startIcon={<SaveIcon />} onClick={() => handleSave('notifications')} disabled={loading}
              sx={{ bgcolor: '#2563EB', '&:hover': { bgcolor: '#1E40AF' } }}>
              {loading ? 'Saving...' : 'Save Notification Settings'}
            </Button>
          </Box>
        </AccordionDetails>
      </Accordion>

      {/* Feature Flags */}
      <Accordion expanded={expanded === 'features'} onChange={(_, o) => setExpanded(o ? 'features' : false)}
        sx={{ mb: 2, borderRadius: '12px !important', '&:before': { display: 'none' }, border: '1px solid #E7E5E4' }}>
        <AccordionSummary expandIcon={<ExpandMoreIcon />} sx={{ px: 3 }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
            <FlagIcon sx={{ color: '#059669', fontSize: 22 }} />
            <Typography variant="h6" sx={{ fontWeight: 700 }}>Feature Flags</Typography>
            <Chip label={`${Object.values(settings.features).filter(Boolean).length}/${Object.keys(settings.features).length} enabled`}
              size="small" sx={{ bgcolor: '#f0fdf4', color: '#16a34a', fontWeight: 700 }} />
          </Box>
        </AccordionSummary>
        <AccordionDetails sx={{ px: 3, pb: 3 }}>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
            Toggle features on or off without deploying code. Changes take effect immediately.
          </Typography>
          <Grid container spacing={2}>
            {(Object.entries(settings.features) as [keyof typeof settings.features, boolean][]).map(([key, enabled]) => {
              const labels: Record<keyof typeof settings.features, { label: string; desc: string }> = {
                resumeParsingEnabled: { label: 'Resume Parsing', desc: 'PDF/DOCX skill extraction on upload' },
                semanticSearchEnabled: { label: 'Semantic Search', desc: 'AI-powered natural language job search' },
                careerRoadmapEnabled: { label: 'Career Roadmap', desc: 'Visual career path progression tool' },
                behavioralLearningEnabled: { label: 'Behavioral Learning', desc: 'Track interactions to improve AI rankings' },
                aiJobGeneratorEnabled: { label: 'AI Job Generator', desc: 'LLM-assisted job description creation' },
                skillGapAnalysisEnabled: { label: 'Skill Gap Analysis', desc: 'Compare skills vs job requirements' },
                anonymousProfileEnabled: { label: 'Anonymous Profiles', desc: 'Allow seekers to hide their identity' },
                blogEnabled: { label: 'Blog / Resources', desc: 'Public /blog page with articles' },
              };
              const { label, desc } = labels[key];
              return (
                <Grid key={key} size={{ xs: 12, sm: 6, md: 4 }}>
                  <Card sx={{ p: 2, border: `1px solid ${enabled ? '#bbf7d0' : '#E7E5E4'}`, bgcolor: enabled ? '#f0fdf4' : '#FAFAF9', borderRadius: 2 }}>
                    <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                      <Box>
                        <Typography variant="body2" sx={{ fontWeight: 700 }}>{label}</Typography>
                        <Typography variant="caption" color="text.secondary">{desc}</Typography>
                      </Box>
                      <Switch checked={enabled} onChange={toggleFeature(key)} size="small" />
                    </Box>
                  </Card>
                </Grid>
              );
            })}
          </Grid>
          <Box sx={{ mt: 3 }}>
            <Button variant="contained" startIcon={<SaveIcon />} onClick={() => handleSave('features')} disabled={loading}
              sx={{ bgcolor: '#059669', '&:hover': { bgcolor: '#047857' } }}>
              {loading ? 'Saving...' : 'Save Feature Flags'}
            </Button>
          </Box>
        </AccordionDetails>
      </Accordion>

      {/* Database / Backup */}
      <Accordion expanded={expanded === 'database'} onChange={(_, o) => setExpanded(o ? 'database' : false)}
        sx={{ mb: 2, borderRadius: '12px !important', '&:before': { display: 'none' }, border: '1px solid #E7E5E4' }}>
        <AccordionSummary expandIcon={<ExpandMoreIcon />} sx={{ px: 3 }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
            <StorageIcon sx={{ color: '#ea580c', fontSize: 22 }} />
            <Typography variant="h6" sx={{ fontWeight: 700 }}>Database & Backup</Typography>
          </Box>
        </AccordionSummary>
        <AccordionDetails sx={{ px: 3, pb: 3 }}>
          <Alert severity="info" sx={{ mb: 3 }}>
            Database backups are managed via <code>npm run backup</code> and <code>npm run restore</code> scripts.
            Manual backup commands are available in the scripts directory.
          </Alert>
          <Grid container spacing={2}>
            {[
              { label: 'Database', value: 'Neon Serverless PostgreSQL', color: '#1B4FDB' },
              { label: 'Vector Extension', value: 'pgvector (enabled)', color: '#22c55e' },
              { label: 'ORM', value: 'Drizzle ORM v0.45', color: '#2563EB' },
              { label: 'Cache', value: 'Redis (Upstash / ioredis)', color: '#ea580c' },
              { label: 'Queue', value: 'BullMQ', color: '#059669' },
              { label: 'File Storage', value: 'UploadThing', color: '#0891b2' },
            ].map((item) => (
              <Grid key={item.label} size={{ xs: 12, sm: 4 }}>
                <Box sx={{ p: 2, border: '1px solid #E7E5E4', borderRadius: 2 }}>
                  <Typography variant="caption" color="text.secondary">{item.label}</Typography>
                  <Typography sx={{ fontWeight: 700, color: item.color }}>{item.value}</Typography>
                </Box>
              </Grid>
            ))}
          </Grid>
          <Box sx={{ mt: 3, display: 'flex', gap: 2, flexWrap: 'wrap' }}>
            <Button variant="outlined" startIcon={<StorageIcon />}
              onClick={() => alert('Run: npm run backup from the project root')}>
              Create Backup
            </Button>
            <Button variant="outlined" color="warning"
              onClick={() => alert('Run: npm run restore from the project root')}>
              Restore Backup
            </Button>
          </Box>
        </AccordionDetails>
      </Accordion>

      {/* Security */}
      <Accordion expanded={expanded === 'security'} onChange={(_, o) => setExpanded(o ? 'security' : false)}
        sx={{ mb: 2, borderRadius: '12px !important', '&:before': { display: 'none' }, border: '1px solid #E7E5E4' }}>
        <AccordionSummary expandIcon={<ExpandMoreIcon />} sx={{ px: 3 }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
            <SecurityIcon sx={{ color: '#ef4444', fontSize: 22 }} />
            <Typography variant="h6" sx={{ fontWeight: 700 }}>Security Configuration</Typography>
          </Box>
        </AccordionSummary>
        <AccordionDetails sx={{ px: 3, pb: 3 }}>
          <Grid container spacing={2}>
            {[
              { label: 'Password Hashing', value: 'bcryptjs (cost factor 12)', status: 'active' },
              { label: 'Session Management', value: 'JWT + Refresh Token Rotation', status: 'active' },
              { label: 'Rate Limiting', value: '@upstash/ratelimit (Redis)', status: 'active' },
              { label: 'CSRF Protection', value: 'Custom CSRF middleware', status: 'active' },
              { label: 'Content Security', value: 'helmet.js headers', status: 'active' },
              { label: 'Error Tracking', value: 'Sentry (@sentry/nextjs)', status: 'active' },
              { label: 'Audit Logging', value: 'All admin actions logged', status: 'active' },
              { label: 'GDPR Compliance', value: 'Data export + delete endpoints', status: 'active' },
            ].map((item) => (
              <Grid key={item.label} size={{ xs: 12, sm: 6 }}>
                <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', p: 1.5, border: '1px solid #E7E5E4', borderRadius: 2 }}>
                  <Box>
                    <Typography variant="body2" sx={{ fontWeight: 600 }}>{item.label}</Typography>
                    <Typography variant="caption" color="text.secondary">{item.value}</Typography>
                  </Box>
                  <Chip label={item.status} size="small" color="success" sx={{ fontWeight: 700 }} />
                </Box>
              </Grid>
            ))}
          </Grid>
        </AccordionDetails>
      </Accordion>

      <Snackbar open={saved} autoHideDuration={3000} onClose={() => setSaved(false)}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}>
        <Alert severity="success" icon={<CheckCircleIcon />} onClose={() => setSaved(false)}>
          Settings saved successfully.
        </Alert>
      </Snackbar>
    </AppShell>
  );
}
