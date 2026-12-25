import { createContext, useContext, useMemo, type ReactNode } from 'react';
import { CssBaseline, ThemeProvider } from '@mui/material';
import { createFitTrackTheme } from './theme';
import { useWorkout } from './WorkoutProvider';

type Mode = 'light' | 'dark';
const AppearanceContext = createContext<{ mode: Mode; toggleTheme: () => void; themeDisabled: boolean } | null>(null);

export function AppearanceProvider({ children }: { children: ReactNode }) {
  const { themeMode: mode, changeTheme, ready, themeBusy, unitsBusy } = useWorkout();
  const theme = useMemo(() => createFitTrackTheme(mode), [mode]);
  return <AppearanceContext.Provider value={{ mode, toggleTheme: () => { void changeTheme(mode === 'dark' ? 'light' : 'dark'); }, themeDisabled: !ready || themeBusy || unitsBusy }}>
    <ThemeProvider theme={theme}><CssBaseline /><div className="appearance-root" data-theme={mode}>{children}</div></ThemeProvider>
  </AppearanceContext.Provider>;
}

export function useAppearance() {
  const context = useContext(AppearanceContext);
  if (!context) throw new Error('Appearance controls need AppearanceProvider.');
  return context;
}
