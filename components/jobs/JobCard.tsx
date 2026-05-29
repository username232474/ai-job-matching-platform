'use client';

import { Card, CardContent, Typography, Box, Chip, Button } from '@mui/material';
import LocationOnIcon from '@mui/icons-material/LocationOn';
import WorkIcon from '@mui/icons-material/Work';
import { useRouter } from 'next/navigation';

export default function JobCard({ id, title, company, location, jobType, salaryMin, salaryMax, matchScore }: any) {
  const router = useRouter();
  
  return (
    <Card sx={{ mb: 2, cursor: 'pointer', '&:hover': { transform: 'translateY(-2px)', boxShadow: 6 }, transition: 'all 0.2s' }} onClick={() => router.push(`/jobs/${id}`)}>
      <CardContent>
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
          <Box>
            <Typography variant="h6" sx={{ fontWeight: 600 }}>{title}</Typography>
            <Typography variant="body2" color="text.secondary">{company}</Typography>
          </Box>
          {matchScore && <Chip label={`${matchScore}% Match`} color={matchScore >= 70 ? 'success' : 'warning'} size="small" />}
        </Box>
        <Box sx={{ display: 'flex', gap: 2, mt: 2 }}>
          <Chip icon={<LocationOnIcon />} label={location || 'Remote'} size="small" variant="outlined" />
          <Chip icon={<WorkIcon />} label={jobType} size="small" variant="outlined" />
          {salaryMin && <Typography variant="caption">${salaryMin?.toLocaleString()}+</Typography>}
        </Box>
        <Button size="small" sx={{ mt: 2 }}>View Details →</Button>
      </CardContent>
    </Card>
  );
}
