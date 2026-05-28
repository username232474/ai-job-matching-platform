'use client';

import { useEffect, useState } from 'react';
import { useRouter, useParams } from 'next/navigation';
import {
  Typography,
  Box,
  Paper,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Select,
  MenuItem,
  FormControl,
  Button,
  Alert,
  CircularProgress,
  Accordion,
  AccordionSummary,
  AccordionDetails,
  Chip,
} from '@mui/material';
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import { useAuth } from '@/contexts/AuthContext';
import { AppShell } from '@/components/layout/AppShell';
import { formatStatusLabel } from '@/components/applications/ApplicationStatus';
import { fetchJobApplicants, updateApplicationStatus } from '@/lib/api/applications';
import type { ApplicantView, ApplicationStatus as Status } from '@/lib/types/jobs';

const STATUS_OPTIONS: Status[] = ['applied', 'reviewed', 'shortlisted', 'rejected', 'hired'];

export default function EmployerApplicantsPage() {
  const { user, loading: authLoading } = useAuth();
  const router = useRouter();
  const params = useParams();
  const jobId = String(params.jobId);

  const [applicants, setApplicants] = useState<ApplicantView[]>([]);
  const [jobTitle, setJobTitle] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!authLoading && !user) router.push('/login');
  }, [user, authLoading, router]);

  useEffect(() => {
    if (!user) return;
    if (
      !user.role.toUpperCase().includes('EMPLOYER') &&
      !user.role.toUpperCase().includes('ADMIN')
    ) {
      setLoading(false);
      return;
    }
    fetchJobApplicants(jobId)
      .then((data) => {
        setApplicants(data.applicants);
        setJobTitle(data.jobTitle ?? '');
      })
      .catch(() => setError('Failed to load applicants'))
      .finally(() => setLoading(false));
  }, [user, jobId]);

  if (authLoading || !user) return null;

  if (
    !user.role.toUpperCase().includes('EMPLOYER') &&
    !user.role.toUpperCase().includes('ADMIN')
  ) {
    return (
      <AppShell>
        <Alert severity="warning">This page is for employers only.</Alert>
      </AppShell>
    );
  }

  const handleStatusChange = async (applicationId: string, newStatus: Status) => {
    try {
      await updateApplicationStatus(applicationId, newStatus);
      setApplicants((prev) =>
        prev.map((a) =>
          a.applicationId === applicationId ? { ...a, status: newStatus } : a
        )
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update status');
    }
  };

  return (
    <AppShell maxWidth="xl">
      <Button
        startIcon={<ArrowBackIcon />}
        onClick={() => router.push(`/jobs/${jobId}`)}
        sx={{ mb: 2 }}
      >
        Back to job
      </Button>

      <Typography variant="h4" gutterBottom>
        Applicants{jobTitle ? ` — ${jobTitle}` : ''}
      </Typography>

      {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}

      {loading ? (
        <Box sx={{ textAlign: 'center', py: 8 }}>
          <CircularProgress />
        </Box>
      ) : applicants.length === 0 ? (
        <Alert severity="info">No applicants yet for this job.</Alert>
      ) : (
        <TableContainer component={Paper}>
          <Table>
            <TableHead>
              <TableRow>
                <TableCell>Name</TableCell>
                <TableCell>Email</TableCell>
                <TableCell>Match Score</TableCell>
                <TableCell>Status</TableCell>
                <TableCell>Applied Date</TableCell>
                <TableCell>Cover Letter</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {applicants.map((applicant) => (
                <TableRow key={applicant.applicationId} hover>
                  <TableCell>{applicant.seekerName}</TableCell>
                  <TableCell>{applicant.seekerEmail}</TableCell>
                  <TableCell>
                    {applicant.matchScore != null ? (
                      <Chip
                        label={`${Math.round(applicant.matchScore)}%`}
                        size="small"
                        color={
                          applicant.matchScore >= 80
                            ? 'success'
                            : applicant.matchScore >= 60
                              ? 'warning'
                              : 'default'
                        }
                      />
                    ) : (
                      'N/A'
                    )}
                  </TableCell>
                  <TableCell>
                    <FormControl size="small" sx={{ minWidth: 150 }}>
                      <Select
                        value={applicant.status}
                        onChange={(e) =>
                          handleStatusChange(
                            applicant.applicationId,
                            e.target.value as Status
                          )
                        }
                      >
                        {STATUS_OPTIONS.map((s) => (
                          <MenuItem key={s} value={s}>
                            {formatStatusLabel(s)}
                          </MenuItem>
                        ))}
                      </Select>
                    </FormControl>
                  </TableCell>
                  <TableCell>
                    {new Date(applicant.appliedAt).toLocaleDateString()}
                  </TableCell>
                  <TableCell sx={{ maxWidth: 280 }}>
                    {applicant.coverLetter ? (
                      <Accordion disableGutters elevation={0} sx={{ border: 1, borderColor: 'divider' }}>
                        <AccordionSummary expandIcon={<ExpandMoreIcon />}>
                          <Typography variant="body2" noWrap>
                            {applicant.coverLetter.slice(0, 80)}…
                          </Typography>
                        </AccordionSummary>
                        <AccordionDetails>
                          <Typography variant="body2" sx={{ whiteSpace: 'pre-wrap' }}>
                            {applicant.coverLetter}
                          </Typography>
                        </AccordionDetails>
                      </Accordion>
                    ) : (
                      <Typography variant="body2" color="text.secondary">
                        No cover letter
                      </Typography>
                    )}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      )}
    </AppShell>
  );
}
