import { createContext, useContext, useMemo, useState, type ReactNode } from 'react';
import { CssBaseline, ThemeProvider } from '@mui/material';
import { createFitTrackTheme } from './theme';

type Mode = 'light' | 'dark';
const AppearanceContext = createContext<{ mode: Mode; toggleTheme: () => void } | null>(null);

export function AppearanceProvider({ children }: { children: ReactNode }) {
  const [mode, setMode] = useState<Mode>('dark');
  const theme = useMemo(() => createFitTrackTheme(mode), [mode]);
  return <AppearanceContext.Provider value={{ mode, toggleTheme: () => setMode(current => current === 'dark' ? 'light' : 'dark') }}>
    <ThemeProvider theme={theme}><CssBaseline /><div className="appearance-root" data-theme={mode}>{children}</div></ThemeProvider>
  </AppearanceContext.Provider>;
}

export function useAppearance() {
  const context = useContext(AppearanceContext);
  if (!context) throw new Error('Appearance controls need AppearanceProvider.');
  return context;
}
