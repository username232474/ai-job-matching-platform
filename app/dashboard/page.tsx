'use client';

import { useState, useEffect, useCallback } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { useRouter } from 'next/navigation';
import {
  Box,
  CircularProgress,
} from '@mui/material';
import { AppShell } from '@/components/layout/AppShell';
import { JobSeekerHome } from '@/src/frontend/components/dashboard/JobSeekerHome';

export default function DashboardPage() {
  const { user, loading: authLoading } = useAuth();
  const router = useRouter();

  const fetchStats = useCallback(async () => {
    // stats loaded by JobSeekerHome internally — placeholder for future use
  }, []);

  useEffect(() => {
    if (!authLoading && !user) {
      router.push('/login');
      return;
    }
    if (user?.role === 'admin') {
      router.replace('/admin');
      return;
    }
    if (user?.role === 'employer') {
      router.replace('/employer/dashboard');
      return;
    }
    if (user) {
      fetchStats();
    }
  }, [user, authLoading, fetchStats, router]);

  if (authLoading) {
    return (
      <AppShell>
        <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '40vh' }}>
          <CircularProgress />
        </Box>
      </AppShell>
    );
  }

  if (!user) return null;

  // Job seekers — JobSeekerHome handles its own loading state
  return (
    <AppShell maxWidth="lg" noPadding>
      <JobSeekerHome userName={user.name} />
    </AppShell>
  );
}
