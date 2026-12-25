import { Link, useRouterState } from '@tanstack/react-router';
import { useEffect, useState, type ReactNode } from 'react';
import { AppBar, Button, Dialog, DialogTitle, DialogContent, DialogActions, BottomNavigation, BottomNavigationAction, Menu, MenuItem, ToggleButton, ToggleButtonGroup } from '@mui/material';
import { Dumbbell, LayoutGrid, Heart, ArrowUpRight, Download, Zap, ChevronRight, Smartphone, WifiOff, TrendingUp, CalendarDays, Sparkles, Ruler, Ellipsis, Sun, Moon } from 'lucide-react';
import { LogIn, LogOut, UserRound } from 'lucide-react';
import { useAppearance } from './AppearanceProvider';
import { AccountControl, useLogOut } from './AccountControl';
import { useWorkout } from './WorkoutProvider';
import { registerOfflineSupport } from '@/lib/pwa';
// Every page in the menu. The first four also sit in the phone's bottom bar; the rest open from "More".
const NAV = [
  { key: 'library', to: '/', label: 'Exercise library', short: 'Library', icon: LayoutGrid },
  { key: 'workout', to: '/my-workout', label: 'My workout', short: 'My workout', icon: Dumbbell },
  { key: 'planner', to: '/planner', label: 'Planner', short: 'Planner', icon: CalendarDays },
  { key: 'progress', to: '/progress', label: 'Progress', short: 'Progress', icon: TrendingUp },
  { key: 'coach', to: '/coach', label: 'AI coach', short: 'AI coach', icon: Sparkles },
  { key: 'body', to: '/body', label: 'Body', short: 'Body', icon: Ruler },
  { key: 'favourites', to: '/favourites', label: 'Favourites', short: 'Favourites', icon: Heart },
] as const;
const MOBILE_MAIN = NAV.slice(0, 4);
const MOBILE_MORE = NAV.slice(4);
type InstallEvent = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: string }> };
export function Layout({ children }: { children: ReactNode }) {
  const { mode, toggleTheme, themeDisabled } = useAppearance();
  const pathname = useRouterState({ select: s => s.location.pathname });
  const { routines, favourites, draft, ready, units, unitsBusy, changeUnits, account } = useWorkout();
  const logOut = useLogOut();
  const [installEvent, setInstallEvent] = useState<InstallEvent | null>(null);
  const [installHelp, setInstallHelp] = useState(false);
  const [offline, setOffline] = useState(false);
  useEffect(() => {
    void registerOfflineSupport();
    const install = (e: Event) => { e.preventDefault(); setInstallEvent(e as InstallEvent); };
    const update = () => setOffline(!navigator.onLine);
    update(); window.addEventListener('beforeinstallprompt', install); window.addEventListener('online', update); window.addEventListener('offline', update);
    return () => { window.removeEventListener('beforeinstallprompt', install); window.removeEventListener('online', update); window.removeEventListener('offline', update); };
  }, []);
  const install = async () => { if (!installEvent) { setInstallHelp(true); return; } await installEvent.prompt(); await installEvent.userChoice; setInstallEvent(null); };
  const [moreAnchor, setMoreAnchor] = useState<HTMLElement | null>(null);
  const current = NAV.find(n => n.to !== '/' && pathname === n.to) ?? (pathname.startsWith('/session/') ? NAV[1] : NAV[0]);
  const onAccountPage = pathname === '/auth' || pathname === '/reset-password';
  const active = onAccountPage ? 'account' : current.key;
  const count = (key: string) => key === 'workout' ? routines.length + (draft.length ? 1 : 0) : key === 'favourites' ? favourites.length : null;
  return <div className="app-shell">
    <aside className="sidebar"><Link to="/" className="brand"><span className="brand-icon"><Dumbbell size={24} /></span>Fit<span>Track</span><span className="brand-dot">.</span></Link>
      <span className="nav-label">YOUR TRAINING SPACE</span>
      <nav aria-label="Main navigation">{NAV.map(item => { const Icon = item.icon; const total = count(item.key); return <Link key={item.key} to={item.to} className={`nav-item ${active === item.key ? 'active' : ''}`}><Icon size={19} />{item.label}{total !== null && (total > 0 || item.key === 'workout') && <span className="nav-count">{total}</span>}</Link>; })}</nav>
      <div className="sidebar-bottom"><div className="install-card"><span className="install-icon"><Smartphone size={21} /></span><h3>Your gym. Anywhere.</h3><p>Keep FitTrack a tap away.<br />Add it to your home screen.</p><Button variant="outlined" onClick={() => void install()} endIcon={<Download size={15} />}>Install FitTrack</Button></div>
      <div className="sidebar-footer"><span className="status-dot" />Made for your next rep.</div><small>FITTRACK © {new Date().getFullYear()}</small></div>
    </aside>
    <div className="main-area"><AppBar position="static" color="transparent" elevation={0} className="topbar"><div className="breadcrumb">Your space<ChevronRight size={14} /><strong>{onAccountPage ? 'Account' : current.label}</strong></div><div className="topbar-right"><span className="cloud-status"><span className={`status-dot ${ready ? '' : 'connecting'}`} />{ready ? (account ? 'Account connected' : 'Guest space connected') : 'Connecting personal space'}</span><ToggleButtonGroup className="unit-toggle" exclusive size="small" value={units} aria-label="Weight and measurement units" onChange={(_event, value: string | null) => { if (value === 'metric' || value === 'imperial') void changeUnits(value); }}><ToggleButton value="metric" disabled={!ready || unitsBusy || themeDisabled} aria-label="Use kilograms and centimetres">kg/cm</ToggleButton><ToggleButton value="imperial" disabled={!ready || unitsBusy || themeDisabled} aria-label="Use pounds and inches">lb/in</ToggleButton></ToggleButtonGroup><Button className="theme-toggle" variant="outlined" disabled={themeDisabled} onClick={toggleTheme} aria-label={mode === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'} startIcon={mode === 'dark' ? <Sun size={17} /> : <Moon size={17} />}>{mode === 'dark' ? 'Light' : 'Dark'}</Button><AccountControl /></div></AppBar>
      {offline && <div className="offline-notice"><WifiOff size={18} />You’re offline. Previously visited pages may be available after installation; searching new exercises and saving routines require a connection. Finish an already opened workout, edit notes or remove workouts: they are saved on this device and sync when you reconnect.</div>}
      <main className="main-content">{children}</main>
      <footer className="content-footer"><span>A little stronger, every day.</span><a href="https://wger.de/en/software/api" target="_blank" rel="noreferrer">Exercise data by wger<ArrowUpRight size={13} /></a></footer>
    </div>
    <BottomNavigation className="mobile-nav" value={MOBILE_MAIN.some(n => n.key === active) ? active : 'more'} showLabels>{MOBILE_MAIN.map(item => { const Icon = item.icon; return <BottomNavigationAction key={item.key} component={Link} to={item.to} label={item.short} value={item.key} icon={<Icon size={21} />} />; })}<BottomNavigationAction label="More" value="more" icon={<Ellipsis size={21} />} aria-haspopup="menu" onClick={(event: React.MouseEvent<HTMLElement>) => setMoreAnchor(event.currentTarget)} /></BottomNavigation>
    <Menu anchorEl={moreAnchor} open={Boolean(moreAnchor)} onClose={() => setMoreAnchor(null)} anchorOrigin={{ vertical: 'top', horizontal: 'right' }} transformOrigin={{ vertical: 'bottom', horizontal: 'right' }}>{MOBILE_MORE.map(item => { const Icon = item.icon; return <MenuItem key={item.key} component={Link} to={item.to} selected={active === item.key} onClick={() => setMoreAnchor(null)} className="more-item"><Icon size={18} />{item.label}</MenuItem>; })}<MenuItem component={Link} to="/auth" selected={pathname === '/auth'} onClick={() => setMoreAnchor(null)} className="more-item">{account ? <UserRound size={18} /> : <LogIn size={18} />}{account ? 'Account' : 'Log in or sign up'}</MenuItem>{account && <MenuItem onClick={() => { setMoreAnchor(null); void logOut(); }} className="more-item"><LogOut size={18} />Log out</MenuItem>}</Menu>
    <Dialog open={installHelp} onClose={() => setInstallHelp(false)}><DialogTitle>Take FitTrack with you</DialogTitle><DialogContent><p>On iPhone: open the published website in Safari, tap Share, then Add to Home Screen.</p><p>On Android: open it in Chrome, then choose Install app or Add to Home screen from the menu.</p><p>Installation and offline features are available on the published website, not inside this preview. Without an account, your saves belong to this browser only and clearing browser data removes access. Log in or sign up to keep them with your account.</p></DialogContent><DialogActions><Button onClick={() => setInstallHelp(false)}>Got it</Button></DialogActions></Dialog>
  </div>;
}
export function PageIntro({ eyebrow, title, description, children }: { eyebrow: string; title: string; description: string; children?: ReactNode }) { return <div className="page-intro"><div><span className="eyebrow"><Zap size={13} />{eyebrow}</span><h1>{title}</h1><p>{description}</p></div>{children}</div>; }
