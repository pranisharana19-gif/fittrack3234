import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Alert, Button, CircularProgress, Dialog, DialogActions, DialogContent, DialogTitle } from '@mui/material';
import { ChevronRight, Medal } from 'lucide-react';
import { useWorkout } from './WorkoutProvider';
import { formatDay, TrendChart } from './TrendChart';
import { dailyBest, fetchBests, fetchLifts, recordHistory } from '@/lib/progress';
import { formatWeight, toDisplayWeight, weightUnit } from '@/lib/units';

const shortDate = (iso: string) => new Date(iso).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' });

/** The best weight for each exercise. Choosing one opens its weight chart and every record it set. */
export function PersonalBests() {
  const { ready, units } = useWorkout();
  const [open, setOpen] = useState('');
  const bests = useQuery({ queryKey: ['progress', 'bests'], queryFn: fetchBests, enabled: ready });
  const lifts = useQuery({ queryKey: ['progress', 'lifts', open], queryFn: () => fetchLifts(open), enabled: ready && Boolean(open) });
  const list = bests.data ?? [];
  const days = dailyBest(lifts.data ?? []);
  const records = recordHistory(days).reverse();
  return <section className="summary-section" aria-label="Personal bests"><div className="section-heading"><div><h2>Personal bests<span className="section-count">{list.length}</span></h2><p>The heaviest weight you have logged for each exercise. Choose one to see its history.</p></div></div>
    {bests.isError ? <Alert severity="error" action={<Button color="inherit" onClick={() => void bests.refetch()}>Try again</Button>}>Your personal bests could not be loaded.</Alert>
      : list.length ? <ul className="best-list">{list.map(best => <li key={best.name}><button type="button" className="panel best-card" onClick={() => setOpen(best.name)} aria-label={`${best.name}: best ${formatWeight(best.bestKg, units)}. Show history`}>
        <span className="stat-icon rose"><Medal size={19} /></span>
        <span className="best-name"><strong>{best.name}</strong><span>{best.group ? `${best.group} · ` : ''}{best.sessions} {best.sessions === 1 ? 'workout' : 'workouts'} · last {formatWeight(best.lastKg, units)}</span></span>
        <span className="best-value"><strong>{formatWeight(best.bestKg, units)}</strong><span>{best.bestReps ? `× ${best.bestReps} reps · ` : ''}{shortDate(best.achievedAt)}</span></span>
        <ChevronRight size={17} />
      </button></li>)}</ul>
      : <div className="empty-state panel"><Medal size={32} /><h3>No weights logged yet</h3><p>Type the weight you lift before you complete a set, and your best for each exercise appears here.</p></div>}
    <Dialog open={Boolean(open)} onClose={() => setOpen('')} fullWidth maxWidth="sm"><DialogTitle>{open}</DialogTitle><DialogContent>
      {lifts.isError ? <Alert severity="error">This history could not be loaded. Close and try again.</Alert> : lifts.isPending ? <div className="loading-state"><CircularProgress /></div> : <>
        {days.length > 1 ? <TrendChart series={days.map(d => ({ date: d.date, value: Math.round(toDisplayWeight(d.kg, units) * 100) / 100 }))} label="Weight" unit={weightUnit(units)} /> : <p className="chart-empty">Log this exercise on another day to see your weight chart.</p>}
        <h3 className="record-title">Personal-best history</h3>
        <ol className="record-list">{records.map((record, index) => <li key={record.date}><strong>{formatWeight(record.kg, units)}</strong><span>{formatDay(record.date, true)}</span><span className="record-gain">{index === 0 ? 'Current best' : ''}{record.gain === null ? (index === 0 ? ' · first record' : 'First record') : `${index === 0 ? ' · ' : ''}+${formatWeight(record.gain, units)}`}</span></li>)}</ol>
      </>}
    </DialogContent><DialogActions><Button onClick={() => setOpen('')}>Close</Button></DialogActions></Dialog>
  </section>;
}
