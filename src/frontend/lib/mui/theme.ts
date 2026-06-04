import { createTheme } from '@mui/material/styles';

const theme = createTheme({
  palette: {
    primary: { main: '#2563eb' },
  },
  typography: {
    button: { textTransform: 'none' },
  },
});

export default theme;
