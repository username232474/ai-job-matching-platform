'use client';

import { useState } from 'react';
import {
  Box,
  Typography,
  TextField,
  Button,
  Paper,
  Chip,
  CircularProgress,
  Alert,
  Grid,
  Divider,
} from '@mui/material';
import AutoAwesomeIcon from '@mui/icons-material/AutoAwesome';
import ContentCopyIcon from '@mui/icons-material/ContentCopy';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';

interface GeneratedJob {
  description: string;
  requirements: string[];
  suggestedSkills: string[];
  benefits: string[];
}

export default function AIJobGenerator() {
  const [jobTitle, setJobTitle] = useState('');
  const [industry, setIndustry] = useState('');
  const [experienceLevel, setExperienceLevel] = useState('Mid-Level');
  const [skillsInput, setSkillsInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [generated, setGenerated] = useState<GeneratedJob | null>(null);
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState('');

  const handleGenerate = async () => {
    if (!jobTitle) return;
    setLoading(true);
    setError('');
    const keySkills = skillsInput.split(',').map(s => s.trim()).filter(s => s);
    try {
      const response = await fetch('/api/employer/generate-job', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title: jobTitle, industry, experienceLevel, keySkills }),
      });
      const data = await response.json();
      if (data.success) {
        setGenerated(data.generated);
      } else {
        setError(data.error || 'Failed to generate job description');
      }
    } catch {
      setError('Network error. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <Box>
      <Paper sx={{ p: 4, mb: 4 }}>
        <Typography variant="h6" sx={{ fontWeight: 600, mb: 2, display: 'flex', alignItems: 'center', gap: 1 }}>
          <AutoAwesomeIcon sx={{ color: '#4f46e5' }} />
          AI Job Description Generator
        </Typography>
        
        <Grid container spacing={3}>
          <Grid size={{ xs: 12, md: 6 }}>
            <TextField
              fullWidth
              label="Job Title *"
              value={jobTitle}
              onChange={(e) => setJobTitle(e.target.value)}
              placeholder="e.g., Senior React Developer"
            />
          </Grid>
          <Grid size={{ xs: 12, md: 6 }}>
            <TextField
              fullWidth
              label="Industry"
              value={industry}
              onChange={(e) => setIndustry(e.target.value)}
              placeholder="e.g., Technology, Finance, Healthcare"
            />
          </Grid>
          <Grid size={{ xs: 12, md: 6 }}>
            <TextField
              fullWidth
              select
              label="Experience Level"
              value={experienceLevel}
              onChange={(e) => setExperienceLevel(e.target.value)}
              slotProps={{ select: { native: true } }}
            >
              <option value="Entry">Entry Level</option>
              <option value="Junior">Junior</option>
              <option value="Mid-Level">Mid-Level</option>
              <option value="Senior">Senior</option>
              <option value="Lead">Lead</option>
            </TextField>
          </Grid>
          <Grid size={{ xs: 12, md: 6 }}>
            <TextField
              fullWidth
              label="Key Skills (comma-separated)"
              value={skillsInput}
              onChange={(e) => setSkillsInput(e.target.value)}
              placeholder="e.g., React, TypeScript, Node.js"
            />
          </Grid>
        </Grid>
        
        <Button
          variant="contained"
          startIcon={loading ? <CircularProgress size={20} color="inherit" /> : <AutoAwesomeIcon />}
          onClick={handleGenerate}
          disabled={loading || !jobTitle}
          sx={{ mt: 3, bgcolor: '#4f46e5' }}
        >
          {loading ? 'Generating...' : 'Generate Job Description'}
        </Button>

        {error && <Alert severity="error" sx={{ mt: 2 }} onClose={() => setError('')}>{error}</Alert>}
      </Paper>

      {generated && (
        <Paper sx={{ p: 4 }}>
          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
            <Typography variant="h6" sx={{ fontWeight: 600 }}>
              Generated Job Description
            </Typography>
            <Button
              size="small"
              startIcon={copied ? <CheckCircleIcon /> : <ContentCopyIcon />}
              onClick={() => copyToClipboard(generated.description)}
              color={copied ? 'success' : 'primary'}
            >
              {copied ? 'Copied!' : 'Copy'}
            </Button>
          </Box>
          
          <Box sx={{ mb: 3, p: 2, bgcolor: '#f5f5f5', borderRadius: 2 }}>
            <Typography variant="body1" sx={{ whiteSpace: 'pre-wrap' }}>
              {generated.description}
            </Typography>
          </Box>
          
          <Divider sx={{ my: 2 }} />
          
          <Typography variant="subtitle1" sx={{ fontWeight: 600, mb: 1 }}>
            Requirements
          </Typography>
          <Box component="ul" sx={{ mb: 3 }}>
            {generated.requirements.map((req, i) => (
              <li key={i}>
                <Typography variant="body2">{req}</Typography>
              </li>
            ))}
          </Box>
          
          <Typography variant="subtitle1" sx={{ fontWeight: 600, mb: 1 }}>
            Suggested Skills
          </Typography>
          <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1, mb: 3 }}>
            {generated.suggestedSkills.map((skill, i) => (
              <Chip key={i} label={skill} size="small" color="primary" variant="outlined" />
            ))}
          </Box>
          
          <Typography variant="subtitle1" sx={{ fontWeight: 600, mb: 1 }}>
          Benefits
          </Typography>
          <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1 }}>
            {generated.benefits.map((benefit, i) => (
              <Chip key={i} label={benefit} size="small" variant="outlined" />
            ))}
          </Box>
          
          <Button
            fullWidth
            variant="contained"
            onClick={() => {
              // Pre-fill the job creation form
              sessionStorage.setItem('aiGeneratedJob', JSON.stringify(generated));
              window.location.href = '/jobs/create';
            }}
            sx={{ mt: 3, bgcolor: '#4f46e5' }}
          >
            Use This Template to Post Job
          </Button>
        </Paper>
      )}
    </Box>
  );
}
