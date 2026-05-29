'use client';

import { Box, Chip, Tooltip } from '@mui/material';
import VerifiedIcon from '@mui/icons-material/Verified';
import EmojiEventsIcon from '@mui/icons-material/EmojiEvents';
import TrendingUpIcon from '@mui/icons-material/TrendingUp';

interface ProfileBadgeProps {
  completionPercentage: number;
  skillsCount: number;
  hasResume: boolean;
}

export default function ProfileBadge({ completionPercentage, skillsCount, hasResume }: ProfileBadgeProps) {
  const badges = [];

  if (completionPercentage === 100) {
    badges.push({
      label: 'Complete Profile',
      icon: <VerifiedIcon />,
      color: 'success' as const,
      tooltip: 'Your profile is 100% complete!'
    });
  }

  if (skillsCount >= 5) {
    badges.push({
      label: 'Skill Master',
      icon: <EmojiEventsIcon />,
      color: 'primary' as const,
      tooltip: 'You have 5+ skills listed'
    });
  }

  if (hasResume) {
    badges.push({
      label: 'Ready to Apply',
      icon: <TrendingUpIcon />,
      color: 'info' as const,
      tooltip: 'Resume uploaded'
    });
  }

  if (badges.length === 0) return null;

  return (
    <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap', mb: 2 }}>
      {badges.map((badge, index) => (
        <Tooltip key={index} title={badge.tooltip}>
          <Chip
            icon={badge.icon}
            label={badge.label}
            color={badge.color}
            size="small"
            variant="outlined"
          />
        </Tooltip>
      ))}
    </Box>
  );
}
