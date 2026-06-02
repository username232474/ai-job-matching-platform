'use client';

import { type ReactNode } from 'react';
import Link from 'next/link';
import { Box, Container, AppBar, Toolbar, Button, Typography } from '@mui/material';

export default function EmployerLayout({ children }: { children: ReactNode }) {
  return (
    <>
      <AppBar position="static" color="primary" sx={{ mb: 4 }}>
        <Container>
          <Toolbar disableGutters sx={{ gap: 2, flexWrap: 'wrap', py: 1 }}>
            <Typography variant="h6" sx={{ flexGrow: 1, fontWeight: 700 }}>
              Employer Studio
            </Typography>
            <Button color="inherit" component={Link} href="/employer/dashboard">
              Dashboard
            </Button>
            <Button color="inherit" component={Link} href="/employer/pipeline">
              Pipeline
            </Button>
            <Button color="inherit" component={Link} href="/employer/insights">
              Insights
            </Button>
            <Button color="inherit" component={Link} href="/employer/compare">
              Compare
            </Button>
            <Button color="inherit" component={Link} href="/employer/talent-pool">
              Talent Pool
            </Button>
            <Button color="inherit" component={Link} href="/employer/jobs">
              Jobs
            </Button>
          </Toolbar>
        </Container>
      </AppBar>
      <Container sx={{ pb: 6 }}>{children}</Container>
    </>
  );
}
