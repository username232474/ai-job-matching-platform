'use client';

import { Chip } from '@mui/material';
import type { ApplicationStatus } from '@shared/types/jobs';

export function statusColor(
  status: ApplicationStatus
): 'info' | 'warning' | 'success' | 'error' | 'secondary' | 'default' {
  switch (status) {
    case 'applied':
      return 'info';
    case 'reviewed':
      return 'warning';
    case 'shortlisted':
      return 'success';
    case 'rejected':
      return 'error';
    case 'hired':
      return 'secondary';
    default:
      return 'default';
  }
}

export function formatStatusLabel(status: ApplicationStatus): string {
  return status.charAt(0).toUpperCase() + status.slice(1);
}

interface Props {
  status: ApplicationStatus;
  size?: 'small' | 'medium';
}

export function ApplicationStatus({ status, size = 'small' }: Props) {
  return (
    <Chip
      label={formatStatusLabel(status)}
      color={statusColor(status)}
      size={size}
    />
  );
}
