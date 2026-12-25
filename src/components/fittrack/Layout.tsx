import { Link, useRouterState } from '@tanstack/react-router';
import { useEffect, useState, type ReactNode } from 'react';
import { AppBar, Button, Dialog, DialogTitle, DialogContent, DialogActions, BottomNavigation, BottomNavigationAction, Chip } from '@mui/material';
import { Dumbbell, LayoutGrid, Heart, ArrowUpRight, Download, Zap, ChevronRight, Smartphone, WifiOff, ClipboardCheck, TrendingUp } from 'lucide-react';
import { useWorkout } from './WorkoutProvider';
import { registerOfflineSupport } from '@/lib/pwa';
type InstallEvent = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: string }> };
export function Layout({ children }: { children: ReactNode }) {
  const pathname = useRouterState({ select: s => s.location.pathname });
  const { routines, favourites, draft, ready } = useWorkout();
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
  const active = pathname === '/progress' ? 'progress' : pathname === '/my-workout' || pathname.startsWith('/session/') ? 'workout' : pathname === '/favourites' ? 'favourites' : pathname === '/brief-check' ? 'brief' : 'library';
  return <div className="app-shell">
    <aside className="sidebar"><Link to="/" className="brand"><span className="brand-icon"><Dumbbell size={24} /></span>Fit<span>Track</span><span className="brand-dot">.</span></Link>
      <span className="nav-label">YOUR TRAINING SPACE</span>
      <nav aria-label="Main navigation"><Link to="/" className={`nav-item ${active === 'library' ? 'active' : ''}`}><LayoutGrid size={19} />Exercise library</Link>
        <Link to="/my-workout" className={`nav-item ${active === 'workout' ? 'active' : ''}`}><Dumbbell size={19} />My workout<span className="nav-count">{routines.length + (draft.length ? 1 : 0)}</span></Link>
        <Link to="/favourites" className={`nav-item ${active === 'favourites' ? 'active' : ''}`}><Heart size={19} />Favourites{favourites.length > 0 && <span className="nav-count">{favourites.length}</span>}</Link>
        <Link to="/progress" className={`nav-item ${active === 'progress' ? 'active' : ''}`}><TrendingUp size={19} />Progress</Link>
        <Link to="/brief-check" className={`nav-item ${active === 'brief' ? 'active' : ''}`}><ClipboardCheck size={19} />Brief check</Link></nav>
      <div className="sidebar-bottom"><div className="install-card"><span className="install-icon"><Smartphone size={21} /></span><h3>Your gym. Anywhere.</h3><p>Keep FitTrack a tap away.<br />Add it to your home screen.</p><Button variant="outlined" onClick={() => void install()} endIcon={<Download size={15} />}>Install FitTrack</Button></div>
      <div className="sidebar-footer"><span className="status-dot" />Made for your next rep.</div><small>FITTRACK © {new Date().getFullYear()}</small></div>
    </aside>
    <div className="main-area"><AppBar position="static" color="transparent" elevation={0} className="topbar"><div className="breadcrumb">Your space<ChevronRight size={14} /><strong>{active === 'progress' ? 'Progress' : active === 'workout' ? 'My workout' : active === 'favourites' ? 'Favourites' : active === 'brief' ? 'Brief check' : 'Exercise library'}</strong></div><div className="topbar-right"><span className="cloud-status"><span className={`status-dot ${ready ? '' : 'connecting'}`} />{ready ? 'Personal space connected' : 'Connecting personal space'}</span><span className="avatar">P</span></div></AppBar>
      {offline && <div className="offline-notice"><WifiOff size={18} />You’re offline. Previously visited pages may be available after installation; searching new exercises and saving require a connection.</div>}
      <main className="main-content">{children}</main>
      <footer className="content-footer"><span>A little stronger, every day.</span><a href="https://wger.de/en/software/api" target="_blank" rel="noreferrer">Exercise data by wger<ArrowUpRight size={13} /></a></footer>
    </div>
    <BottomNavigation className="mobile-nav" value={active} showLabels><BottomNavigationAction component={Link} to="/" label="Library" value="library" icon={<LayoutGrid size={21} />} /><BottomNavigationAction component={Link} to="/my-workout" label="My workout" value="workout" icon={<Dumbbell size={21} />} /><BottomNavigationAction component={Link} to="/favourites" label="Favourites" value="favourites" icon={<Heart size={21} />} /><BottomNavigationAction component={Link} to="/progress" label="Progress" value="progress" icon={<TrendingUp size={21} />} /><BottomNavigationAction component={Link} to="/brief-check" label="Brief check" value="brief" icon={<ClipboardCheck size={21} />} /></BottomNavigation>
    <Dialog open={installHelp} onClose={() => setInstallHelp(false)}><DialogTitle>Take FitTrack with you</DialogTitle><DialogContent><p>On iPhone: open the published website in Safari, tap Share, then Add to Home Screen.</p><p>On Android: open it in Chrome, then choose Install app or Add to Home screen from the menu.</p><p>Installation and offline features are available on the published website, not inside this preview. Your saves belong to this browser’s private personal space; clearing browser data removes access.</p></DialogContent><DialogActions><Button onClick={() => setInstallHelp(false)}>Got it</Button></DialogActions></Dialog>
  </div>;
}
export function PageIntro({ eyebrow, title, description, children }: { eyebrow: string; title: string; description: string; children?: ReactNode }) { return <div className="page-intro"><div><span className="eyebrow"><Zap size={13} />{eyebrow}</span><h1>{title}</h1><p>{description}</p></div>{children}</div>; }
