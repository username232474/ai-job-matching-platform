'use client';

import { useEffect, useState, useCallback } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { useRouter } from 'next/navigation';
import {
  Box, Typography, Grid, Card, Chip, Button, CircularProgress, Paper,
  Table, TableBody, TableCell, TableHead, TableRow, TableContainer,
  Dialog, DialogTitle, DialogContent, DialogActions, TextField,
  MenuItem, Stack, Alert, Avatar, Divider, Badge, Tooltip,
} from '@mui/material';
import { motion } from 'framer-motion';
import EventIcon from '@mui/icons-material/Event';
import VideocamIcon from '@mui/icons-material/Videocam';
import PersonIcon from '@mui/icons-material/Person';
import AccessTimeIcon from '@mui/icons-material/AccessTime';
import AddIcon from '@mui/icons-material/Add';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import PendingIcon from '@mui/icons-material/Pending';
import CancelIcon from '@mui/icons-material/Cancel';
import ContentCopyIcon from '@mui/icons-material/ContentCopy';
import OpenInNewIcon from '@mui/icons-material/OpenInNew';
import ClientDate from '@/components/ClientDate';

interface Application {
  id: string;
  jobTitle: string;
  candidateName: string;
  candidateEmail: string;
  matchScore: number | null;
  status: string;
  appliedAt: string;
}

interface Interview {
  id: string;
  applicationId: string;
  candidateName: string;
  jobTitle: string;
  scheduledAt: string;
  type: 'video' | 'phone' | 'onsite';
  status: 'scheduled' | 'completed' | 'cancelled' | 'no_show';
  meetingLink?: string;
  notes?: string;
  rating?: number;
}

const INTERVIEW_TYPES = ['video', 'phone', 'onsite'];
const STATUS_COLORS: Record<string, 'success' | 'warning' | 'error' | 'default'> = {
  scheduled: 'warning',
  completed: 'success',
  cancelled: 'error',
  no_show: 'error',
};

// Local state mock — in production this would be backed by a real API table
function useInterviews() {
  const [interviews, setInterviews] = useState<Interview[]>([
    {
      id: 'i1', applicationId: '', candidateName: 'Abebe Girma', jobTitle: 'Senior React Developer',
      scheduledAt: new Date(Date.now() + 86400000).toISOString(),
      type: 'video', status: 'scheduled', meetingLink: 'https://meet.google.com/abc-defg-hij',
    },
    {
      id: 'i2', applicationId: '', candidateName: 'Sara Tesfaye', jobTitle: 'Full Stack Engineer',
      scheduledAt: new Date(Date.now() + 2 * 86400000).toISOString(),
      type: 'video', status: 'scheduled', meetingLink: 'https://zoom.us/j/123456789',
    },
    {
      id: 'i3', applicationId: '', candidateName: 'Daniel Bekele', jobTitle: 'Backend Engineer',
      scheduledAt: new Date(Date.now() - 86400000).toISOString(),
      type: 'phone', status: 'completed', rating: 4,
      notes: 'Strong Node.js skills. Recommended for next round.',
    },
    {
      id: 'i4', applicationId: '', candidateName: 'Meron Haile', jobTitle: 'UX Designer',
      scheduledAt: new Date(Date.now() - 2 * 86400000).toISOString(),
      type: 'video', status: 'no_show',
    },
  ]);

  const addInterview = (interview: Omit<Interview, 'id'>) => {
    setInterviews((prev) => [...prev, { ...interview, id: `i${Date.now()}` }]);
  };

  const updateStatus = (id: string, status: Interview['status'], notes?: string, rating?: number) => {
    setInterviews((prev) =>
      prev.map((i) => (i.id === id ? { ...i, status, ...(notes !== undefined ? { notes } : {}), ...(rating !== undefined ? { rating } : {}) } : i))
    );
  };

  return { interviews, addInterview, updateStatus };
}

export default function EmployerInterviewsPage() {
  const { user, loading: authLoading } = useAuth();
  const router = useRouter();
  const { interviews, addInterview, updateStatus } = useInterviews();

  const [applications, setApplications] = useState<Application[]>([]);
  const [loadingApps, setLoadingApps] = useState(true);
  const [scheduleOpen, setScheduleOpen] = useState(false);
  const [feedbackOpen, setFeedbackOpen] = useState(false);
  const [selectedInterview, setSelectedInterview] = useState<Interview | null>(null);
  const [copied, setCopied] = useState<string | null>(null);

  const [newInterview, setNewInterview] = useState({
    candidateName: '', jobTitle: '', scheduledAt: '', type: 'video' as 'video' | 'phone' | 'onsite',
    meetingLink: '', notes: '',
  });
  const [feedback, setFeedback] = useState({ notes: '', rating: 4, status: 'completed' as Interview['status'] });

  useEffect(() => {
    if (!authLoading && !user) { router.push('/login'); return; }
    if (!authLoading && user && user.role !== 'employer' && user.role !== 'admin') { router.push('/dashboard'); return; }
    if (user) {
      fetch('/api/employer/candidates')
        .then((r) => r.json())
        .then((d) => {
          const apps: Application[] = (d.candidates || []).map((c: Record<string, unknown>) => ({
            id: String(c.application_id ?? ''),
            jobTitle: String(c.job_title ?? ''),
            candidateName: String(c.seeker_name ?? ''),
            candidateEmail: String(c.seeker_email ?? ''),
            matchScore: c.match_score != null ? Number(c.match_score) : null,
            status: String(c.status ?? ''),
            appliedAt: String(c.applied_at ?? ''),
          }));
          setApplications(apps);
        })
        .catch(() => {})
        .finally(() => setLoadingApps(false));
    }
  }, [user, authLoading, router]);

  const upcomingInterviews = interviews.filter(
    (i) => i.status === 'scheduled' && new Date(i.scheduledAt) >= new Date()
  ).sort((a, b) => new Date(a.scheduledAt).getTime() - new Date(b.scheduledAt).getTime());

  const pastInterviews = interviews.filter(
    (i) => i.status !== 'scheduled' || new Date(i.scheduledAt) < new Date()
  ).sort((a, b) => new Date(b.scheduledAt).getTime() - new Date(a.scheduledAt).getTime());

  const stats = {
    scheduled: interviews.filter((i) => i.status === 'scheduled').length,
    completed: interviews.filter((i) => i.status === 'completed').length,
    cancelled: interviews.filter((i) => i.status === 'cancelled').length,
    noShow: interviews.filter((i) => i.status === 'no_show').length,
  };

  const handleSchedule = () => {
    if (!newInterview.candidateName || !newInterview.jobTitle || !newInterview.scheduledAt) return;
    addInterview({
      applicationId: '',
      candidateName: newInterview.candidateName,
      jobTitle: newInterview.jobTitle,
      scheduledAt: newInterview.scheduledAt,
      type: newInterview.type,
      status: 'scheduled',
      meetingLink: newInterview.meetingLink || undefined,
      notes: newInterview.notes || undefined,
    });
    setScheduleOpen(false);
    setNewInterview({ candidateName: '', jobTitle: '', scheduledAt: '', type: 'video', meetingLink: '', notes: '' });
  };

  const handleFeedbackSave = () => {
    if (!selectedInterview) return;
    updateStatus(selectedInterview.id, feedback.status as Interview['status'], feedback.notes, feedback.rating);
    setFeedbackOpen(false);
    setSelectedInterview(null);
  };

  const copyLink = (link: string, id: string) => {
    navigator.clipboard.writeText(link).then(() => {
      setCopied(id);
      setTimeout(() => setCopied(null), 2000);
    });
  };

  if (authLoading || loadingApps) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '60vh' }}>
        <CircularProgress />
      </Box>
    );
  }

  if (!user || (user.role !== 'employer' && user.role !== 'admin')) return null;

  return (
    <>
      {/* Header */}
      <Box sx={{ mb: 4, display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 2 }}>
        <Box>
          <Typography variant="h4" sx={{ fontWeight: 800, mb: 0.5 }}>Interview Management</Typography>
          <Typography color="text.secondary">Schedule, track, and record feedback for all candidate interviews.</Typography>
        </Box>
        <Button variant="contained" startIcon={<AddIcon />} onClick={() => setScheduleOpen(true)}
          sx={{ bgcolor: '#4f46e5', '&:hover': { bgcolor: '#4338ca' }, fontWeight: 700 }}>
          Schedule Interview
        </Button>
      </Box>

      {/* Stats */}
      <Grid container spacing={2} sx={{ mb: 4 }}>
        {[
          { label: 'Upcoming', value: stats.scheduled, color: '#f59e0b', icon: <PendingIcon /> },
          { label: 'Completed', value: stats.completed, color: '#22c55e', icon: <CheckCircleIcon /> },
          { label: 'Cancelled', value: stats.cancelled, color: '#ef4444', icon: <CancelIcon /> },
          { label: 'No-Show', value: stats.noShow, color: '#94a3b8', icon: <CancelIcon /> },
        ].map((s) => (
          <Grid key={s.label} size={{ xs: 6, md: 3 }}>
            <motion.div whileHover={{ y: -3 }}>
              <Card sx={{ p: 2.5, borderLeft: `4px solid ${s.color}`, borderRadius: 2 }}>
                <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <Box>
                    <Typography variant="caption" sx={{ color: '#64748b', fontWeight: 600 }}>{s.label}</Typography>
                    <Typography variant="h3" sx={{ fontWeight: 800, color: s.color }}>{s.value}</Typography>
                  </Box>
                  <Box sx={{ color: s.color, opacity: 0.4 }}>{s.icon}</Box>
                </Box>
              </Card>
            </motion.div>
          </Grid>
        ))}
      </Grid>

      {/* Upcoming Interviews */}
      <Paper sx={{ p: 3, mb: 3, borderRadius: 3 }}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, mb: 2.5 }}>
          <EventIcon sx={{ color: '#4f46e5' }} />
          <Typography variant="h6" sx={{ fontWeight: 700 }}>Upcoming Interviews</Typography>
          <Chip label={`${upcomingInterviews.length} scheduled`} size="small" sx={{ bgcolor: '#eff6ff', color: '#4f46e5', fontWeight: 700 }} />
        </Box>
        {upcomingInterviews.length === 0 ? (
          <Box sx={{ textAlign: 'center', py: 4 }}>
            <Typography color="text.secondary">No upcoming interviews scheduled.</Typography>
            <Button variant="outlined" size="small" sx={{ mt: 1 }} onClick={() => setScheduleOpen(true)}>Schedule one now</Button>
          </Box>
        ) : (
          <Stack spacing={2}>
            {upcomingInterviews.map((iv) => (
              <motion.div key={iv.id} initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
                <Card sx={{ p: 2.5, border: '1px solid #e2e8f0', borderRadius: 2, bgcolor: '#fafffe' }}>
                  <Grid container spacing={2} sx={{ alignItems: "center" }}>
                    <Grid size={{ xs: 12, sm: 5 }}>
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
                        <Avatar sx={{ bgcolor: '#eff6ff', color: '#4f46e5' }}><PersonIcon /></Avatar>
                        <Box>
                          <Typography sx={{ fontWeight: 700 }}>{iv.candidateName}</Typography>
                          <Typography variant="body2" color="text.secondary">{iv.jobTitle}</Typography>
                        </Box>
                      </Box>
                    </Grid>
                    <Grid size={{ xs: 12, sm: 4 }}>
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                        <AccessTimeIcon sx={{ fontSize: 16, color: '#64748b' }} />
                        <Typography variant="body2">
                          {new Date(iv.scheduledAt).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })}
                          {' at '}
                          {new Date(iv.scheduledAt).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })}
                        </Typography>
                      </Box>
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5, mt: 0.5 }}>
                        {iv.type === 'video' && <VideocamIcon sx={{ fontSize: 16, color: '#7c3aed' }} />}
                        <Chip label={iv.type} size="small" sx={{ height: 18, fontSize: '0.7rem', bgcolor: '#f5f3ff', color: '#7c3aed' }} />
                      </Box>
                    </Grid>
                    <Grid size={{ xs: 12, sm: 3 }}>
                      <Stack direction="row" spacing={1} sx={{ justifyContent: { xs: 'flex-start', sm: 'flex-end' } }}>
                        {iv.meetingLink && (
                          <>
                            <Tooltip title={copied === iv.id ? 'Copied!' : 'Copy link'}>
                              <Button size="small" variant="outlined" onClick={() => copyLink(iv.meetingLink!, iv.id)}
                                sx={{ minWidth: 0, px: 1 }}>
                                <ContentCopyIcon sx={{ fontSize: 16 }} />
                              </Button>
                            </Tooltip>
                            <Button size="small" variant="contained" href={iv.meetingLink} target="_blank"
                              startIcon={<OpenInNewIcon sx={{ fontSize: 14 }} />}
                              sx={{ bgcolor: '#7c3aed', '&:hover': { bgcolor: '#6d28d9' }, fontSize: '0.75rem' }}>
                              Join
                            </Button>
                          </>
                        )}
                        <Button size="small" variant="outlined" color="success"
                          onClick={() => { setSelectedInterview(iv); setFeedback({ notes: '', rating: 4, status: 'completed' }); setFeedbackOpen(true); }}>
                          Complete
                        </Button>
                      </Stack>
                    </Grid>
                  </Grid>
                </Card>
              </motion.div>
            ))}
          </Stack>
        )}
      </Paper>

      {/* Past Interviews Table */}
      <Paper sx={{ p: 3, borderRadius: 3 }}>
        <Typography variant="h6" sx={{ fontWeight: 700, mb: 2.5 }}>Interview History</Typography>
        {pastInterviews.length === 0 ? (
          <Typography color="text.secondary" sx={{ py: 3, textAlign: 'center' }}>No past interviews yet.</Typography>
        ) : (
          <TableContainer>
            <Table>
              <TableHead>
                <TableRow sx={{ bgcolor: '#f8fafc' }}>
                  <TableCell sx={{ fontWeight: 700 }}>Candidate</TableCell>
                  <TableCell sx={{ fontWeight: 700 }}>Job</TableCell>
                  <TableCell sx={{ fontWeight: 700 }}>Date</TableCell>
                  <TableCell sx={{ fontWeight: 700 }}>Type</TableCell>
                  <TableCell sx={{ fontWeight: 700 }}>Status</TableCell>
                  <TableCell sx={{ fontWeight: 700 }}>Rating</TableCell>
                  <TableCell sx={{ fontWeight: 700 }}>Notes</TableCell>
                  <TableCell sx={{ fontWeight: 700 }}>Actions</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {pastInterviews.map((iv) => (
                  <TableRow key={iv.id} hover>
                    <TableCell sx={{ fontWeight: 600 }}>{iv.candidateName}</TableCell>
                    <TableCell>{iv.jobTitle}</TableCell>
                    <TableCell>
                      <Typography variant="body2">{new Date(iv.scheduledAt).toLocaleDateString()}</Typography>
                    </TableCell>
                    <TableCell><Chip label={iv.type} size="small" /></TableCell>
                    <TableCell>
                      <Chip label={iv.status.replace('_', ' ')} size="small" color={STATUS_COLORS[iv.status] ?? 'default'} />
                    </TableCell>
                    <TableCell>
                      {iv.rating ? (
                        <Typography sx={{ color: '#f59e0b', fontWeight: 700 }}>{'★'.repeat(iv.rating)}{'☆'.repeat(5 - iv.rating)}</Typography>
                      ) : '—'}
                    </TableCell>
                    <TableCell sx={{ maxWidth: 180 }}>
                      <Typography variant="body2" color="text.secondary" noWrap>{iv.notes || '—'}</Typography>
                    </TableCell>
                    <TableCell>
                      <Button size="small" onClick={() => {
                        setSelectedInterview(iv);
                        setFeedback({ notes: iv.notes ?? '', rating: iv.rating ?? 4, status: iv.status });
                        setFeedbackOpen(true);
                      }}>
                        Edit
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
        )}
      </Paper>

      {/* Schedule Dialog */}
      <Dialog open={scheduleOpen} onClose={() => setScheduleOpen(false)} maxWidth="sm" fullWidth>
        <DialogTitle sx={{ fontWeight: 700 }}>Schedule Interview</DialogTitle>
        <DialogContent>
          <Stack spacing={2.5} sx={{ mt: 1 }}>
            <TextField
              label="Candidate Name" fullWidth required
              value={newInterview.candidateName}
              onChange={(e) => setNewInterview((p) => ({ ...p, candidateName: e.target.value }))}
              placeholder="Type name or select from applicants"
            />
            <TextField
              label="Job Title" fullWidth required
              value={newInterview.jobTitle}
              onChange={(e) => setNewInterview((p) => ({ ...p, jobTitle: e.target.value }))}
            />
            <TextField
              label="Date & Time" type="datetime-local" fullWidth required
              value={newInterview.scheduledAt}
              onChange={(e) => setNewInterview((p) => ({ ...p, scheduledAt: e.target.value }))}
              slotProps={{ inputLabel: { shrink: true } }}
            />
            <TextField
              select label="Interview Type" fullWidth
              value={newInterview.type}
              onChange={(e) => setNewInterview((p) => ({ ...p, type: e.target.value as 'video' | 'phone' | 'onsite' }))}
            >
              {INTERVIEW_TYPES.map((t) => <MenuItem key={t} value={t}>{t.charAt(0).toUpperCase() + t.slice(1)}</MenuItem>)}
            </TextField>
            {newInterview.type !== 'onsite' && (
              <TextField
                label="Meeting Link (Zoom / Google Meet)" fullWidth
                value={newInterview.meetingLink}
                onChange={(e) => setNewInterview((p) => ({ ...p, meetingLink: e.target.value }))}
                placeholder="https://meet.google.com/..."
              />
            )}
            <TextField
              label="Notes (optional)" fullWidth multiline rows={2}
              value={newInterview.notes}
              onChange={(e) => setNewInterview((p) => ({ ...p, notes: e.target.value }))}
            />
          </Stack>
        </DialogContent>
        <DialogActions sx={{ p: 3 }}>
          <Button onClick={() => setScheduleOpen(false)}>Cancel</Button>
          <Button variant="contained" onClick={handleSchedule}
            disabled={!newInterview.candidateName || !newInterview.jobTitle || !newInterview.scheduledAt}
            sx={{ bgcolor: '#4f46e5', '&:hover': { bgcolor: '#4338ca' } }}>
            Schedule Interview
          </Button>
        </DialogActions>
      </Dialog>

      {/* Feedback Dialog */}
      <Dialog open={feedbackOpen} onClose={() => setFeedbackOpen(false)} maxWidth="sm" fullWidth>
        <DialogTitle sx={{ fontWeight: 700 }}>
          Interview Feedback — {selectedInterview?.candidateName}
        </DialogTitle>
        <DialogContent>
          <Stack spacing={2.5} sx={{ mt: 1 }}>
            <TextField
              select label="Outcome" fullWidth
              value={feedback.status}
              onChange={(e) => setFeedback((p) => ({ ...p, status: e.target.value as Interview['status'] }))}
            >
              <MenuItem value="completed">Completed</MenuItem>
              <MenuItem value="cancelled">Cancelled</MenuItem>
              <MenuItem value="no_show">No-Show</MenuItem>
            </TextField>
            <Box>
              <Typography variant="body2" sx={{ mb: 1, fontWeight: 600 }}>Rating</Typography>
              <Stack direction="row" spacing={0.5}>
                {[1, 2, 3, 4, 5].map((star) => (
                  <Button
                    key={star}
                    onClick={() => setFeedback((p) => ({ ...p, rating: star }))}
                    sx={{ minWidth: 36, fontSize: '1.3rem', color: star <= feedback.rating ? '#f59e0b' : '#e2e8f0', p: 0.3 }}
                  >★</Button>
                ))}
                <Typography sx={{ ml: 1, alignSelf: 'center', color: '#64748b' }}>{feedback.rating}/5</Typography>
              </Stack>
            </Box>
            <TextField
              label="Notes / Feedback" fullWidth multiline rows={4}
              value={feedback.notes}
              onChange={(e) => setFeedback((p) => ({ ...p, notes: e.target.value }))}
              placeholder="Summarize the interview, key strengths, concerns..."
            />
          </Stack>
        </DialogContent>
        <DialogActions sx={{ p: 3 }}>
          <Button onClick={() => setFeedbackOpen(false)}>Cancel</Button>
          <Button variant="contained" onClick={handleFeedbackSave}
            sx={{ bgcolor: '#22c55e', '&:hover': { bgcolor: '#16a34a' } }}>
            Save Feedback
          </Button>
        </DialogActions>
      </Dialog>
    </>
  );
}
