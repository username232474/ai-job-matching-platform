'use client';
import { Box, Typography } from '@mui/material';
import { BRAND_PRIMARY } from '@frontend/lib/theme/brand';

export function PlatformDemo() {
  return (
    <Box sx={{ position: 'relative', borderRadius: 4, overflow: 'hidden', boxShadow: 8, bgcolor: '#1C1917', p: 0 }}>
      {/* Browser chrome */}
      <Box sx={{ bgcolor: '#292524', px: 2, py: 1.2, display: 'flex', alignItems: 'center', gap: 1 }}>
        <Box sx={{ width: 10, height: 10, borderRadius: '50%', bgcolor: '#ef4444' }} />
        <Box sx={{ width: 10, height: 10, borderRadius: '50%', bgcolor: '#fbbf24' }} />
        <Box sx={{ width: 10, height: 10, borderRadius: '50%', bgcolor: '#10b981' }} />
        <Box sx={{ ml: 2, flex: 1, bgcolor: '#1C1917', borderRadius: 1, px: 1.5, py: 0.4 }}>
          <Typography variant="caption" sx={{ color: '#A8A29E' }}>talentiq2026.vercel.app/dashboard</Typography>
        </Box>
      </Box>
      {/* Platform UI mockup */}
      <Box sx={{ p: 2.5 }}>
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
          <Typography sx={{ color: '#60a5fa', fontWeight: 700, fontSize: 14 }}>🎯 TalentIQ</Typography>
          <Box sx={{ display: 'flex', gap: 1 }}>
            <Box sx={{ bgcolor: '#292524', borderRadius: 1, px: 1.5, py: 0.5 }}>
              <Typography variant="caption" sx={{ color: '#A8A29E' }}>Jobs</Typography>
            </Box>
            <Box sx={{ bgcolor: BRAND_PRIMARY, borderRadius: 1, px: 1.5, py: 0.5 }}>
              <Typography variant="caption" sx={{ color: 'white' }}>Dashboard</Typography>
            </Box>
          </Box>
        </Box>
        <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 1, mb: 2 }}>
          {[['87%', 'Match Score', '#10b981'], ['4', 'Applications', '#3b82f6'], ['12', 'New Jobs', '#8b5cf6']].map(([val, label, color]) => (
            <Box key={label} sx={{ bgcolor: '#292524', borderRadius: 2, p: 1.5, textAlign: 'center' }}>
              <Typography sx={{ color, fontWeight: 700, fontSize: 18 }}>{val}</Typography>
              <Typography variant="caption" sx={{ color: '#78716C' }}>{label}</Typography>
            </Box>
          ))}
        </Box>
        {[
          { title: 'Senior React Developer', company: 'TechCorp Ethiopia', match: '94%' },
          { title: 'Backend Node.js Engineer', company: 'Fintech Startup', match: '87%' },
          { title: 'Full-Stack Next.js Dev', company: 'Digital Agency', match: '81%' },
        ].map((job, i) => (
          <Box key={i} sx={{ bgcolor: '#292524', borderRadius: 2, p: 1.5, mb: 1, display: 'flex', justifyContent: 'space-between', alignItems: 'center', border: i === 0 ? `1px solid ${BRAND_PRIMARY}44` : 'none' }}>
            <Box>
              <Typography sx={{ color: '#E7E5E4', fontWeight: 600, fontSize: 12 }}>{job.title}</Typography>
              <Typography variant="caption" sx={{ color: '#78716C' }}>{job.company}</Typography>
            </Box>
            <Box sx={{ bgcolor: '#10b98122', borderRadius: 1, px: 1, py: 0.3 }}>
              <Typography variant="caption" sx={{ color: '#10b981', fontWeight: 700 }}>{job.match}</Typography>
            </Box>
          </Box>
        ))}
        <Box sx={{ mt: 1.5, bgcolor: BRAND_PRIMARY, borderRadius: 2, p: 1, textAlign: 'center' }}>
          <Typography variant="caption" sx={{ color: 'white', fontWeight: 600 }}>✨ 8 more AI-matched jobs found</Typography>
        </Box>
      </Box>
      <Box sx={{ position: 'absolute', top: 48, right: 12, bgcolor: 'rgba(16,185,129,0.9)', borderRadius: 2, px: 1.2, py: 0.4, display: 'flex', alignItems: 'center', gap: 0.5 }}>
        <Box sx={{ width: 6, height: 6, borderRadius: '50%', bgcolor: 'white' }} />
        <Typography variant="caption" sx={{ color: 'white', fontWeight: 600 }}>LIVE</Typography>
      </Box>
    </Box>
  );
}
