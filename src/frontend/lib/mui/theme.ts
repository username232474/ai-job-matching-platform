import { createTheme } from '@mui/material/styles';

/**
 * Legacy theme file — kept for any direct imports.
 * The active theme is defined in MuiThemeProvider.tsx which uses brand tokens.
 */
const theme = createTheme({
  palette: {
    primary: { main: '#1B4FDB' },
    secondary: { main: '#D97706' },
  },
  typography: {
    button: { textTransform: 'none' },
  },
});

export default theme;
