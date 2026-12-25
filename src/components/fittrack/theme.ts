import { createTheme } from '@mui/material/styles';
export function createFitTrackTheme(mode: 'light' | 'dark') {
  const dark = mode === 'dark';
  return createTheme({
    palette: {
      mode,
      primary: { main: dark ? '#9b79fa' : '#7042c8' },
      success: { main: dark ? '#66c9aa' : '#16745b' },
      error: { main: dark ? '#ef91bd' : '#b32d75' },
      warning: { main: dark ? '#e8bc72' : '#8b5b13' },
      info: { main: dark ? '#a99afa' : '#7042c8' },
      background: { default: dark ? '#10111c' : '#f6f5fb', paper: dark ? '#191a29' : '#ffffff' },
      text: { primary: dark ? '#f3f2fa' : '#242136', secondary: dark ? '#a09eaf' : '#625c75' },
      divider: dark ? '#383544' : '#ded9e9',
    },
    typography: { fontFamily: '"DM Sans", sans-serif', button: { textTransform: 'none', fontWeight: 600 } },
    shape: { borderRadius: 12 },
    components: {
      MuiPaper: { styleOverrides: { root: { backgroundImage: 'none', backgroundColor: 'var(--card)', color: 'var(--foreground)' } } },
      MuiButton: { defaultProps: { disableElevation: true }, styleOverrides: { root: { borderRadius: 9, padding: '10px 18px' } } },
      MuiTextField: { defaultProps: { size: 'small' } },
      MuiInputBase: { styleOverrides: { root: { color: 'var(--foreground)' } } },
      MuiFormLabel: { styleOverrides: { root: { color: 'var(--muted-foreground)', '&.Mui-focused': { color: 'var(--primary)' }, '&.Mui-error': { color: 'var(--rose)' } } } },
      MuiFormHelperText: { styleOverrides: { root: { color: 'var(--muted-foreground)', '&.Mui-error': { color: 'var(--rose)' } } } },
      MuiMenuItem: { styleOverrides: { root: { '&.Mui-selected, &.Mui-selected:hover': { backgroundColor: 'var(--primary-soft)' } } } },
      MuiDivider: { styleOverrides: { root: { borderColor: 'var(--border)' } } },
      MuiChip: { styleOverrides: { root: { fontSize: 12 } } },
      MuiTooltip: { styleOverrides: { tooltip: { backgroundColor: 'var(--foreground)', color: 'var(--background)' } } },
    },
  });
}
