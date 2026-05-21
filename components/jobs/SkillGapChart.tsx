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
import type { SkillGapReport } from '@/lib/types/jobs';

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
}: {
  title: string;
  items: { skill: string; importance?: string }[];
  icon: React.ReactNode;
  color: string;
}) {
  if (items.length === 0) return null;
  return (
    <Box sx={{ mb: 2 }}>
      <Typography variant="subtitle2" sx={{ mb: 1, color }}>
        {title} ({items.length})
      </Typography>
      <List dense disablePadding>
        {items.map((item) => (
          <ListItem key={item.skill} disableGutters sx={{ py: 0.25 }}>
            <ListItemIcon sx={{ minWidth: 32 }}>{icon}</ListItemIcon>
            <ListItemText primary={item.skill} />
            {item.importance && (
              <Chip label={item.importance} size="small" variant="outlined" sx={{ ml: 1 }} />
            )}
          </ListItem>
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
      />
      <SkillList
        title="Skills to learn"
        items={report.missing}
        icon={<CancelIcon sx={{ color: STATUS_COLORS.missing, fontSize: 20 }} />}
        color={STATUS_COLORS.missing}
      />
    </Paper>
  );
}
