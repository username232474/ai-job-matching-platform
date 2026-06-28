'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Box, CircularProgress } from '@mui/material';

// Redirect /register to /login?tab=1 (the register tab)
// This avoids duplicate registration logic and ensures the correct
// email-verification flow is always used.
export default function RegisterPage() {
  const router = useRouter();

  useEffect(() => {
    router.replace('/login?tab=1');
  }, [router]);

  return (
    <Box sx={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
      <CircularProgress />
    </Box>
  );
}
