import { createFileRoute } from '@tanstack/react-router';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect, useState, type ChangeEvent, type FormEvent } from 'react';
import { z } from 'zod';
import { Alert, Button, CircularProgress, Dialog, DialogActions, DialogTitle, IconButton, TextField, ToggleButton, ToggleButtonGroup } from '@mui/material';
import { Ruler, Save, Trash2, TrendingDown, TrendingUp } from 'lucide-react';
import { pageHead } from '@/lib/metadata';
import { PageIntro } from '@/components/fittrack/Layout';
import { useWorkout } from '@/components/fittrack/WorkoutProvider';
import { formatDay, TrendChart } from '@/components/fittrack/TrendChart';
import { deleteMeasurement, EMPTY_FORM, fetchMeasurements, metricChange, metricSeries, METRICS, readMeasurement, saveMeasurement, type MeasurementForm } from '@/lib/body';
import { dayKey } from '@/lib/progress';

export const Route = createFileRoute('/body')({
  // Which measurement the chart shows lives in the address, e.g. /body?metric=waist.
  validateSearch: z.object({ metric: z.string().optional() }),
  head: () => pageHead('Body Measurements — FitTrack', 'Record your weight and body measurements and see how they change over time.'),
  component: Body,
});

type Change = ChangeEvent<HTMLInputElement | HTMLTextAreaElement>;

function Body() {
  const { metric: chosen } = Route.useSearch();
  const navigate = Route.useNavigate();
  const metric = METRICS.find(m => m.key === chosen) ?? METRICS[0];
  const { ready, notice } = useWorkout();
  const queryClient = useQueryClient();
  const [form, setForm] = useState<MeasurementForm>(EMPTY_FORM);
  const [error, setError] = useState('');
  const [deleteId, setDeleteId] = useState('');
  // Today's date depends on the visitor's clock, so it is filled in after the page opens.
  useEffect(() => { setForm(current => current.date ? current : { ...current, date: dayKey(new Date()) }); }, []);
  const entries = useQuery({ queryKey: ['body'], queryFn: fetchMeasurements, enabled: ready });
  const refresh = () => queryClient.invalidateQueries({ queryKey: ['body'] });
  const save = useMutation({
    mutationFn: (input: { date: string; values: Parameters<typeof saveMeasurement>[1] }) => saveMeasurement(input.date, input.values),
    onSuccess: () => { notice('Measurement saved.'); setForm(current => ({ ...EMPTY_FORM, date: current.date })); },
    onError: () => notice('Your measurement could not be saved. Please try again.'),
    onSettled: refresh,
  });
  const remove = useMutation({ mutationFn: deleteMeasurement, onSuccess: () => notice('Measurement removed.'), onError: () => notice('Could not remove the measurement. Please try again.'), onSettled: refresh });
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const result = readMeasurement(form, new Date());
    setError(result.ok ? '' : result.error);
    if (result.ok && !save.isPending) save.mutate({ date: result.date, values: result.values });
  };
  const list = entries.data ?? [];
  const series = metricSeries(list, metric.key);
  const latest = series.at(-1);
  const change = metricChange(list, metric.key);

  return <>
    <PageIntro eyebrow="TRACK THE CHANGE" title="Body measurements" description="Record your weight and measurements, then watch the trend." />
    <div className="brief-grid">
      <form className="panel brief-review" onSubmit={submit} noValidate>
        <div className="section-heading"><div><h2>Add a measurement</h2><p>Fill in what you measured today. Leave the rest empty.</p></div><Ruler size={24} /></div>
        <TextField fullWidth type="date" label="Date" value={form.date} onChange={(e: Change) => { setForm({ ...form, date: e.target.value }); setError(''); }} slotProps={{ inputLabel: { shrink: true } }} />
        <div className="measure-fields">{METRICS.map(m => <TextField key={m.key} label={`${m.label} (${m.unit})`} value={form[m.key]} onChange={(e: Change) => { setForm({ ...form, [m.key]: e.target.value }); setError(''); }} slotProps={{ htmlInput: { inputMode: 'decimal' } }} />)}</div>
        {error && <Alert severity="warning">{error}</Alert>}
        <div className="brief-actions"><small>Saving again for the same date replaces that day’s entry.</small><Button type="submit" variant="contained" disabled={!ready || save.isPending} startIcon={<Save size={17} />}>{save.isPending ? 'Saving…' : 'Save measurement'}</Button></div>
      </form>
      <section className="panel trend-panel" aria-label="Trend">
        <div className="section-heading"><div><h2>{metric.label} trend</h2><p>{latest ? `Latest: ${latest.value} ${metric.unit} on ${formatDay(latest.date)}` : `No ${metric.label.toLowerCase()} recorded yet.`}</p></div>
          {change !== null && <span className={`trend-change ${change === 0 ? '' : 'moved'}`}>{change > 0 ? <TrendingUp size={15} /> : change < 0 ? <TrendingDown size={15} /> : null}{change > 0 ? '+' : ''}{change} {metric.unit}<small>since first entry</small></span>}</div>
        <ToggleButtonGroup exclusive size="small" value={metric.key} aria-label="Measurement shown in the chart" onChange={(_event, value: string | null) => { if (value) void navigate({ to: '.', search: { metric: value }, replace: true }); }}>
          {METRICS.map(m => <ToggleButton key={m.key} value={m.key}>{m.label}</ToggleButton>)}
        </ToggleButtonGroup>
        {entries.isError ? <Alert severity="error" action={<Button color="inherit" onClick={() => void entries.refetch()}>Try again</Button>}>Your measurements could not be loaded.</Alert>
          : !ready || entries.isPending ? <div className="loading-state brief-loading"><CircularProgress /><p>Loading your measurements…</p></div>
          : <TrendChart series={series} label={metric.label} unit={metric.unit} />}
      </section>
    </div>
    <section className="saved-section"><div className="section-heading"><div><h2>History<span className="section-count">{list.length}</span></h2><p>Newest first. Shows up to your last 366 entries.</p></div></div>
      {list.length ? <ol className="history-list measure-history">{list.map(e => <li className="panel" key={e.id}><div><h3>{formatDay(e.date, true)}</h3><p>{METRICS.filter(m => e[m.key] !== null).map(m => `${m.label} ${e[m.key]} ${m.unit}`).join(' · ')}</p></div><IconButton aria-label={`Remove the measurement from ${formatDay(e.date, true)}`} onClick={() => setDeleteId(e.id)}><Trash2 size={17} /></IconButton></li>)}</ol>
        : !entries.isPending && !entries.isError && <div className="empty-state panel"><Ruler size={32} /><h3>No measurements yet</h3><p>Add your first entry above to start your trend.</p></div>}
    </section>
    <Dialog open={Boolean(deleteId)} onClose={() => setDeleteId('')}><DialogTitle>Remove this measurement?</DialogTitle><DialogActions><Button onClick={() => setDeleteId('')}>Keep it</Button><Button color="error" onClick={() => { remove.mutate(deleteId); setDeleteId(''); }}>Remove</Button></DialogActions></Dialog>
  </>;
}
