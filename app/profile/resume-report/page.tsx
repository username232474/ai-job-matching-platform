'use client';

import React, { useState, useEffect } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { useRouter } from 'next/navigation';
import {
  Container,
  Box,
  Typography,
  Button,
  Paper,
  Grid,
  Card,
  CardContent,
  Chip,
  LinearProgress,
  Alert,
  List,
  ListItem,
  ListItemIcon,
  ListItemText,
  Divider,
} from '@mui/material';
import CloudUploadIcon from '@mui/icons-material/CloudUpload';
import PictureAsPdfIcon from '@mui/icons-material/PictureAsPdf';
import AutoAwesomeIcon from '@mui/icons-material/AutoAwesome';
import WorkspacePremiumIcon from '@mui/icons-material/WorkspacePremium';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import { AppShell } from '@/components/layout/AppShell';

interface ParsedResume {
  textLength: number;
  wordCount: number;
  extractedSkills: string[];
  extractedExperience: string[];
  educationLevel: string;
  insights: string[];
}

export default function ResumeReportPage() {
  const { user, loading: authLoading } = useAuth();
  const router = useRouter();
  const [profile, setProfile] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const fetchProfile = async () => {
    try {
      const res = await fetch('/api/profile');
      const data = await res.json();
      if (res.ok) {
        setProfile(data.profile);
      } else {
        setError('Failed to fetch profile data');
      }
    } catch {
      setError('Network error fetching profile');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!authLoading && !user) {
      router.push('/login');
    } else if (user) {
      fetchProfile();
    }
  }, [user, authLoading, router]);

  const handleUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    if (file.type !== 'application/pdf') {
      setError('Please upload a PDF file.');
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setError('File size must be under 5MB.');
      return;
    }

    setUploading(true);
    setError('');
    setSuccess('');

    const formData = new FormData();
    formData.append('resume', file);

    try {
      const res = await fetch('/api/profile/resume', {
        method: 'POST',
        body: formData,
      });
      const data = await res.json();
      if (res.ok) {
        setSuccess('Resume successfully uploaded and parsed by AI!');
        fetchProfile();
      } else {
        setError(data.error || 'Failed to parse resume');
      }
    } catch {
      setError('Network error parsing resume');
    } finally {
      setUploading(false);
    }
  };

  if (authLoading || loading) {
    return (
      <AppShell>
        <Box sx={{ display: 'flex', justifyContent: 'center', py: 8 }}>
          <LinearProgress sx={{ width: '50%' }} />
        </Box>
      </AppShell>
    );
  }

  const resumeJson = profile?.resumeJson ? JSON.parse(profile.resumeJson) : null;
  const hasResume = !!profile?.resumeUrl;

  // Completeness score
  let completeness = 20;
  if (hasResume) completeness += 20;
  if (resumeJson) {
    if (resumeJson.extractedSkills?.length > 0) completeness += 20;
    if (resumeJson.extractedExperience?.length > 0) completeness += 20;
    if (resumeJson.educationLevel !== 'High School') completeness += 20;
  }

  return (
    <AppShell>
      <Container maxWidth="lg">
        <Box sx={{ display: 'flex', gap: 2, mb: 4, alignItems: 'center' }}>
          <Button startIcon={<ArrowBackIcon />} onClick={() => router.push('/profile')}>
            Back to Profile
          </Button>
          <Typography variant="h4" sx={{ fontWeight: 800 }}>
            Resume Intelligence Dashboard
          </Typography>
        </Box>

        {error && <Alert severity="error" sx={{ mb: 3 }}>{error}</Alert>}
        {success && <Alert severity="success" sx={{ mb: 3 }}>{success}</Alert>}

        <Grid container spacing={3}>
          {/* Resume Upload File Widget */}
          <Grid size={{ xs: 12, md: 4 }}>
            <Card sx={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
              <CardContent sx={{ flexGrow: 1, textAlign: 'center', p: 4 }}>
                <Typography variant="h6" sx={{ fontWeight: 700, mb: 2 }}>
                  Your Resume File
                </Typography>

                {hasResume ? (
                  <Box sx={{ mb: 4 }}>
                    <PictureAsPdfIcon sx={{ fontSize: 80, color: 'error.main', mb: 2 }} />
                    <Typography variant="body1" sx={{ fontWeight: 600 }}>
                      PDF Resume Active
                    </Typography>
                    <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
                      Analyzed on {new Date(profile.updatedAt).toLocaleDateString()}
                    </Typography>
                    <Button variant="outlined" href={profile.resumeUrl} target="_blank" fullWidth>
                      Download Uploaded PDF
                    </Button>
                  </Box>
                ) : (
                  <Box sx={{ py: 4, mb: 2 }}>
                    <PictureAsPdfIcon sx={{ fontSize: 80, color: 'text.disabled', mb: 2 }} />
                    <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
                      No PDF resume uploaded yet. Upload your CV to extract skills and enable semantic matching.
                    </Typography>
                  </Box>
                )}

                <Box>
                  <input
                    type="file"
                    accept=".pdf"
                    onChange={handleUpload}
                    style={{ display: 'none' }}
                    id="resume-upload-dash"
                    disabled={uploading}
                  />
                  <label htmlFor="resume-upload-dash">
                    <Button
                      variant="contained"
                      component="span"
                      startIcon={<CloudUploadIcon />}
                      fullWidth
                      disabled={uploading}
                    >
                      {uploading ? 'Processing AI parser...' : 'Upload New CV (PDF)'}
                    </Button>
                  </label>
                  {uploading && <LinearProgress sx={{ mt: 2 }} />}
                </Box>
              </CardContent>
            </Card>
          </Grid>

          {/* AI Parsing Insights Dashboard */}
          <Grid size={{ xs: 12, md: 8 }}>
            <Card sx={{ height: '100%' }}>
              <CardContent sx={{ p: 4 }}>
                <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
                  <Typography variant="h5" sx={{ fontWeight: 800 }}>
                    AI Parser Extracted Data
                  </Typography>
                  <Chip
                    icon={<WorkspacePremiumIcon />}
                    label={`Completeness: ${completeness}%`}
                    color="primary"
                    sx={{ fontWeight: 600 }}
                  />
                </Box>
                <Divider sx={{ mb: 3 }} />

                {resumeJson ? (
                  <Grid container spacing={3}>
                    {/* Skills extracted */}
                    <Grid size={{ xs: 12 }}>
                      <Typography variant="subtitle1" sx={{ fontWeight: 700, mb: 1, display: 'flex', alignItems: 'center' }}>
                        <AutoAwesomeIcon sx={{ fontSize: 20, color: 'primary.main', mr: 1 }} />
                        Extracted Skills ({resumeJson.extractedSkills?.length || 0})
                      </Typography>
                      <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1, p: 2, border: '1px solid', borderColor: 'divider', borderRadius: 2, bgcolor: '#f8fafc' }}>
                        {resumeJson.extractedSkills?.length > 0 ? (
                          resumeJson.extractedSkills.map((skill: string) => (
                            <Chip key={skill} label={skill} color="secondary" variant="outlined" size="small" />
                          ))
                        ) : (
                          <Typography variant="body2" color="text.secondary">No technical skills detected automatically.</Typography>
                        )}
                      </Box>
                    </Grid>

                    {/* Education Level */}
                    <Grid size={{ xs: 12, sm: 6 }}>
                      <Typography variant="subtitle1" sx={{ fontWeight: 700, mb: 1 }}>
                        Detected Education Background
                      </Typography>
                      <Paper sx={{ p: 2, bgcolor: '#f8fafc', border: '1px solid', borderColor: 'divider' }}>
                        <Typography variant="body1" sx={{ fontWeight: 600 }}>
                          {resumeJson.educationLevel}
                        </Typography>
                      </Paper>
                    </Grid>

                    {/* Stats */}
                    <Grid size={{ xs: 12, sm: 6 }}>
                      <Typography variant="subtitle1" sx={{ fontWeight: 700, mb: 1 }}>
                        Resume Stats
                      </Typography>
                      <Paper sx={{ p: 2, bgcolor: '#f8fafc', border: '1px solid', borderColor: 'divider', display: 'flex', gap: 4 }}>
                        <Box>
                          <Typography variant="caption" color="text.secondary">Words Count</Typography>
                          <Typography variant="body1" sx={{ fontWeight: 600 }}>{resumeJson.wordCount}</Typography>
                        </Box>
                        <Box>
                          <Typography variant="caption" color="text.secondary">Text Density</Typography>
                          <Typography variant="body1" sx={{ fontWeight: 600 }}>{resumeJson.textLength} chars</Typography>
                        </Box>
                      </Paper>
                    </Grid>

                    {/* Experience lines */}
                    <Grid size={{ xs: 12 }}>
                      <Typography variant="subtitle1" sx={{ fontWeight: 700, mb: 1 }}>
                        Identified Professional History Snippets
                      </Typography>
                      <List sx={{ border: '1px solid', borderColor: 'divider', borderRadius: 2, p: 0, overflow: 'hidden' }}>
                        {resumeJson.extractedExperience?.length > 0 ? (
                          resumeJson.extractedExperience.map((exp: string, index: number) => (
                            <ListItem key={index} sx={{ borderBottom: index < resumeJson.extractedExperience.length - 1 ? '1px solid' : 'none', borderColor: 'divider', bgcolor: '#ffffff' }}>
                              <ListItemText primary={exp} />
                            </ListItem>
                          ))
                        ) : (
                          <ListItem sx={{ py: 3, textAlign: 'center', display: 'block' }}>
                            <Typography variant="body2" color="text.secondary">No explicit work experience lines detected in pdf.</Typography>
                          </ListItem>
                        )}
                      </List>
                    </Grid>

                    {/* AI Suggestions / Insights */}
                    <Grid size={{ xs: 12 }}>
                      <Typography variant="subtitle1" sx={{ fontWeight: 700, mb: 1, color: 'primary.main', display: 'flex', alignItems: 'center' }}>
                        <AutoAwesomeIcon sx={{ fontSize: 20, mr: 1 }} />
                        AI Feedback & Recommendations
                      </Typography>
                      <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
                        {resumeJson.insights?.map((insight: string, idx: number) => (
                          <Alert
                            key={idx}
                            severity={insight.toLowerCase().includes('strong') || insight.toLowerCase().includes('excellent') ? 'success' : 'info'}
                            sx={{ borderRadius: 2 }}
                          >
                            {insight}
                          </Alert>
                        ))}
                      </Box>
                    </Grid>
                  </Grid>
                ) : (
                  <Box sx={{ textAlign: 'center', py: 8 }}>
                    <AutoAwesomeIcon sx={{ fontSize: 48, color: 'text.disabled', mb: 2 }} />
                    <Typography variant="body1" sx={{ fontWeight: 600 }}>
                      No parsed intelligence yet
                    </Typography>
                    <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
                      Upload your PDF resume in the left panel to trigger the AI processing pipeline and unlock semantic job-matching.
                    </Typography>
                  </Box>
                )}
              </CardContent>
            </Card>
          </Grid>
        </Grid>
      </Container>
    </AppShell>
  );
}
