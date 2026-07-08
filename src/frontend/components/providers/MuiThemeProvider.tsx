'use client';

import React from 'react';
import { ThemeProvider, createTheme } from '@mui/material/styles';
import CssBaseline from '@mui/material/CssBaseline';
import { ColorModeProvider, useColorMode } from '@/contexts/ColorModeContext';
import {
  BRAND_PRIMARY,
  BRAND_SECONDARY,
  BRAND_AMBER,
  BRAND_TEAL,
  NEUTRAL_50,
  NEUTRAL_100,
  NEUTRAL_200,
  NEUTRAL_500,
  NEUTRAL_700,
  NEUTRAL_900,
} from '@frontend/lib/theme/brand';

function buildTheme(mode: 'light' | 'dark') {
  return createTheme({
    palette: {
      mode,
      primary: {
        main:         BRAND_PRIMARY,    // #1B4FDB — rich indigo
        light:        '#3B82F6',
        dark:         '#1E40AF',
        contrastText: '#ffffff',
      },
      secondary: {
        main:         BRAND_AMBER,      // #D97706 — warm amber accent
        light:        '#F59E0B',
        dark:         '#B45309',
        contrastText: '#ffffff',
      },
      success: {
        main:         BRAND_TEAL,       // #0F766E — match scores, hired status
        light:        '#14B8A6',
        dark:         '#0D6B63',
        contrastText: '#ffffff',
      },
      background: {
        default: mode === 'dark' ? '#0F0F0F' : NEUTRAL_50,   // warm white / near-black
        paper:   mode === 'dark' ? '#1C1917' : '#FFFFFF',
      },
      text: {
        primary:   mode === 'dark' ? '#F5F5F4' : NEUTRAL_900,   // warm heading color
        secondary: mode === 'dark' ? '#A8A29E' : NEUTRAL_500,
      },
      divider: mode === 'dark' ? '#292524' : NEUTRAL_200,
      action: {
        hover:    mode === 'dark' ? 'rgba(255,255,255,0.06)' : 'rgba(27,79,219,0.04)',
        selected: mode === 'dark' ? 'rgba(255,255,255,0.10)' : 'rgba(27,79,219,0.08)',
      },
    },
    typography: {
      fontFamily: 'var(--font-inter), "Inter", "Roboto", "Helvetica Neue", Arial, sans-serif',
      h1: { fontWeight: 800, letterSpacing: '-0.03em', color: mode === 'dark' ? '#F5F5F4' : NEUTRAL_900 },
      h2: { fontWeight: 700, letterSpacing: '-0.02em' },
      h3: { fontWeight: 700, letterSpacing: '-0.015em' },
      h4: { fontWeight: 700 },
      h5: { fontWeight: 600 },
      h6: { fontWeight: 600 },
      subtitle1: { fontWeight: 500 },
      body1: { lineHeight: 1.65 },
      body2: { lineHeight: 1.6, color: mode === 'dark' ? '#A8A29E' : NEUTRAL_700 },
      button: { textTransform: 'none', fontWeight: 600, letterSpacing: '0.01em' },
    },
    shape: {
      borderRadius: 8,
    },
    components: {
      MuiCssBaseline: {
        styleOverrides: {
          body: {
            backgroundColor: mode === 'dark' ? '#0F0F0F' : NEUTRAL_50,
          },
        },
      },
      MuiButton: {
        styleOverrides: {
          root: {
            borderRadius: 8,
            padding: '8px 20px',
            boxShadow: 'none',
            fontWeight: 600,
            '&:hover': {
              boxShadow: '0 4px 14px rgba(27,79,219,0.22)',
            },
            '&.MuiButton-containedPrimary': {
              background: `linear-gradient(135deg, ${BRAND_PRIMARY} 0%, ${BRAND_SECONDARY} 100%)`,
              '&:hover': {
                background: `linear-gradient(135deg, #1E40AF 0%, ${BRAND_PRIMARY} 100%)`,
              },
            },
            '&.MuiButton-containedSecondary': {
              background: `linear-gradient(135deg, ${BRAND_AMBER} 0%, #F59E0B 100%)`,
              color: '#fff',
              '&:hover': {
                background: `linear-gradient(135deg, #B45309 0%, ${BRAND_AMBER} 100%)`,
              },
            },
          },
        },
      },
      MuiPaper: {
        styleOverrides: {
          root: {
            borderRadius: 12,
            backgroundImage: 'none',
            boxShadow:
              mode === 'dark'
                ? '0 1px 3px rgba(0,0,0,0.5), 0 1px 2px rgba(0,0,0,0.4)'
                : '0 1px 4px rgba(0,0,0,0.05), 0 1px 2px rgba(0,0,0,0.04)',
          },
        },
      },
      MuiCard: {
        styleOverrides: {
          root: {
            borderRadius: 12,
            backgroundImage: 'none',
            border: mode === 'light' ? `1px solid ${NEUTRAL_200}` : 'none',
            boxShadow:
              mode === 'dark'
                ? '0 1px 3px rgba(0,0,0,0.5)'
                : '0 1px 4px rgba(0,0,0,0.05)',
            '&:hover': {
              boxShadow:
                mode === 'dark'
                  ? '0 4px 16px rgba(0,0,0,0.4)'
                  : '0 4px 16px rgba(0,0,0,0.09)',
            },
          },
        },
      },
      MuiChip: {
        styleOverrides: {
          root: {
            borderRadius: 6,
            fontWeight: 500,
          },
        },
      },
      MuiAppBar: {
        styleOverrides: {
          root: {
            backgroundImage: 'none',
          },
        },
      },
      MuiTextField: {
        defaultProps: { variant: 'outlined' },
      },
      MuiLinearProgress: {
        styleOverrides: {
          root: { borderRadius: 4 },
        },
      },
      MuiTableHead: {
        styleOverrides: {
          root: {
            '& .MuiTableCell-head': {
              backgroundColor: mode === 'dark' ? '#292524' : NEUTRAL_100,
              fontWeight: 700,
              fontSize: '0.8rem',
              textTransform: 'uppercase',
              letterSpacing: '0.04em',
              color: mode === 'dark' ? '#A8A29E' : NEUTRAL_500,
            },
          },
        },
      },
      MuiTableRow: {
        styleOverrides: {
          root: {
            '&:hover': {
              backgroundColor: mode === 'dark' ? 'rgba(255,255,255,0.03)' : 'rgba(27,79,219,0.025)',
            },
          },
        },
      },
    },
  });
}

function ThemedApp({ children }: { children: React.ReactNode }) {
  const { mode } = useColorMode();
  const theme = buildTheme(mode);

  return (
    <ThemeProvider theme={theme}>
      <CssBaseline />
      {children}
    </ThemeProvider>
  );
}

export function MuiThemeProvider({ children }: { children: React.ReactNode }) {
  return (
    <ColorModeProvider>
      <ThemedApp>{children}</ThemedApp>
    </ColorModeProvider>
  );
}
