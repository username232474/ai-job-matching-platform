'use client';

import {
  Box,
  Typography,
  Paper,
  List,
  ListItem,
  ListItemIcon,
  ListItemText,
  Chip,
} from '@mui/material';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import WarningAmberIcon from '@mui/icons-material/WarningAmber';
import CancelIcon from '@mui/icons-material/Cancel';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  Cell,
} from 'recharts';
import type { SkillGapReport } from '@shared/types/jobs';

const STATUS_COLORS = {
  matched: '#2e7d32',
  partial: '#ed6c02',
  missing: '#d32f2f',
};

function SkillList({
  title,
  items,
  icon,
  color,
  showResources = false,
}: {
  title: string;
  items: { skill: string; importance?: string }[];
  icon: React.ReactNode;
  color: string;
  showResources?: boolean;
}) {
  if (items.length === 0) return null;
  return (
    <Box sx={{ mb: 2 }}>
      <Typography variant="subtitle2" sx={{ mb: 1, color, fontWeight: 600 }}>
        {title} ({items.length})
      </Typography>
      <List dense disablePadding>
        {items.map((item) => (
          <Box key={item.skill} sx={{ mb: 1.5 }}>
            <ListItem disableGutters sx={{ py: 0.25, display: 'flex', alignItems: 'center' }}>
              <ListItemIcon sx={{ minWidth: 32 }}>{icon}</ListItemIcon>
              <ListItemText
                primary={item.skill}
                slotProps={{
                  primary: { variant: 'body2' },
                }}
              />
              {item.importance && (
                <Chip label={item.importance} size="small" variant="outlined" sx={{ ml: 1, height: 20, fontSize: '0.7rem' }} />
              )}
            </ListItem>
            {showResources && (
              <Box sx={{ pl: 4, display: 'flex', gap: 1, flexWrap: 'wrap', alignItems: 'center' }}>
                <Typography variant="caption" color="text.secondary">Recommend: </Typography>
                <a
                  href={`https://www.coursera.org/search?query=${encodeURIComponent(item.skill)}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  style={{ textDecoration: 'none' }}
                >
                  <Chip label="Coursera" size="small" sx={{ height: 18, fontSize: '0.65rem', cursor: 'pointer' }} color="primary" variant="outlined" clickable />
                </a>
                <a
                  href={`https://www.udemy.com/courses/search/?q=${encodeURIComponent(item.skill)}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  style={{ textDecoration: 'none' }}
                >
                  <Chip label="Udemy" size="small" sx={{ height: 18, fontSize: '0.65rem', cursor: 'pointer' }} color="secondary" variant="outlined" clickable />
                </a>
                <a
                  href={`https://www.youtube.com/results?search_query=${encodeURIComponent(item.skill + ' course')}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  style={{ textDecoration: 'none' }}
                >
                  <Chip label="YouTube" size="small" sx={{ height: 18, fontSize: '0.65rem', cursor: 'pointer' }} color="error" variant="outlined" clickable />
                </a>
              </Box>
            )}
          </Box>
        ))}
      </List>
    </Box>
  );
}

export function SkillGapChart({ report }: { report: SkillGapReport }) {
  const chartData = [
    { name: 'Matched', count: report.matched.length, fill: STATUS_COLORS.matched },
    { name: 'Partial', count: report.partial.length, fill: STATUS_COLORS.partial },
    { name: 'Missing', count: report.missing.length, fill: STATUS_COLORS.missing },
  ];

  return (
    <Paper sx={{ p: 3 }}>
      <Typography variant="h6" gutterBottom>
        Skill gap analysis
      </Typography>
      {report.estimatedWeeksToClose != null && (
        <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
          Estimated time to close gaps: ~{report.estimatedWeeksToClose} weeks
        </Typography>
      )}

      <Box sx={{ height: 200, mb: 3 }}>
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={chartData} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
            <XAxis dataKey="name" tick={{ fontSize: 12 }} />
            <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
            <Tooltip />
            <Bar dataKey="count" radius={[4, 4, 0, 0]}>
              {chartData.map((entry, i) => (
                <Cell key={entry.name} fill={entry.fill} />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </Box>

      <SkillList
        title="Skills you have"
        items={report.matched}
        icon={<CheckCircleIcon sx={{ color: STATUS_COLORS.matched, fontSize: 20 }} />}
        color={STATUS_COLORS.matched}
      />
      <SkillList
        title="Partially matched"
        items={report.partial}
        icon={<WarningAmberIcon sx={{ color: STATUS_COLORS.partial, fontSize: 20 }} />}
        color={STATUS_COLORS.partial}
        showResources={true}
      />
      <SkillList
        title="Skills to learn"
        items={report.missing}
        icon={<CancelIcon sx={{ color: STATUS_COLORS.missing, fontSize: 20 }} />}
        color={STATUS_COLORS.missing}
        showResources={true}
      />
    </Paper>
  );
}
