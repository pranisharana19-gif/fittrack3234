import { createFileRoute, Link, useNavigate } from '@tanstack/react-router';
import { useEffect, useRef, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Button, CircularProgress, IconButton, LinearProgress, TextField, ToggleButton, ToggleButtonGroup } from '@mui/material';
import { ArrowLeft, Check, Flag, Layers, Timer, Undo2 } from 'lucide-react';
import { pageHead } from '@/lib/metadata';
import { PageIntro } from '@/components/fittrack/Layout';
import { useWorkout } from '@/components/fittrack/WorkoutProvider';
import { completedExercises, fetchBests, finishSession, formatClock, MAX_NOTE_LENGTH, newRecords, readWeight, REST_CHOICES, restRemaining, validateWorkoutNote } from '@/lib/progress';
import { formatWeight, toDisplayWeight, weightUnit } from '@/lib/units';
export const Route = createFileRoute('/session/$id')({ head: () => pageHead('Workout in progress — FitTrack', 'Follow your saved routine set by set, rest with a countdown timer, and log the workout when you finish.'), component: WorkoutSession });
function WorkoutSession() {
  const { id } = Route.useParams();
  const { routines, ready, notice, units } = useWorkout();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const routine = routines.find(r => r.id === id);
  // done[exercise id] = how many sets of that exercise are finished.
  const [done, setDone] = useState<Record<number, number>>({});
  // weights[exercise id] = the kg used in each finished set (null when the box was left blank).
  const [weights, setWeights] = useState<Record<number, (number | null)[]>>({});
  // What is typed in each weight box right now, and which box holds a weight that cannot be used.
  const [typed, setTyped] = useState<Record<number, string>>({});
  const [weightError, setWeightError] = useState<{ id: number; message: string } | null>(null);
  const bests = useQuery({ queryKey: ['progress', 'bests'], queryFn: fetchBests, enabled: ready });
  const [restLength, setRestLength] = useState(60);
  const [rest, setRest] = useState<{ endsAt: number; length: number } | null>(null);
  const [now, setNow] = useState(0);
  const [restOver, setRestOver] = useState(false);
  const [saving, setSaving] = useState(false);
  const [notes, setNotes] = useState('');
  const noteError = validateWorkoutNote(notes);
  const previousUnits = useRef(units);
  const remaining = rest ? restRemaining(rest.endsAt, now) : 0;
  // While a rest is running, re-read the clock a few times a second.
  useEffect(() => {
    if (!rest) return;
    const timer = window.setInterval(() => setNow(Date.now()), 250);
    return () => window.clearInterval(timer);
  }, [rest]);
  // When the countdown reaches zero, stop it and tell the visitor.
  useEffect(() => {
    if (rest && now >= rest.endsAt) { setRest(null); setRestOver(true); if ('vibrate' in navigator) navigator.vibrate(300); }
  }, [rest, now]);
  // Convert unfinished typed weights too, so changing units never changes their meaning.
  useEffect(() => {
    const previous = previousUnits.current;
    if (previous === units) return;
    setTyped(current => {
      const next: Record<number, string> = {};
      for (const [key, text] of Object.entries(current)) {
        const parsed = readWeight(text, previous);
        next[Number(key)] = 'error' in parsed || parsed.kg === null ? text : String(Math.round(toDisplayWeight(parsed.kg, units) * 100) / 100);
      }
      return next;
    });
    previousUnits.current = units; setWeightError(null);
  }, [units]);
  if (!routine) return <div className="empty-state panel">{ready ? <><Layers size={32} /><h2>This routine could not be found</h2><p>It may have been deleted. Choose another saved routine to start.</p></> : <><CircularProgress /><p>Getting your routine ready…</p></>}<Button component={Link} to="/my-workout" variant="contained">Back to my workout</Button></div>;
  const totalSets = routine.exercises.reduce((total, e) => total + e.sets, 0);
  const doneSets = routine.exercises.reduce((total, e) => total + Math.min(done[e.exercise.id] ?? 0, e.sets), 0);
  const startRest = (length: number) => { const start = Date.now(); setNow(start); setRest({ endsAt: start + length * 1000, length }); setRestOver(false); };
  const completeSet = (exerciseId: number, count: number, weightText: string) => {
    const weight = readWeight(weightText, units);
    if ('error' in weight) { setWeightError({ id: exerciseId, message: weight.error }); return; }
    setWeightError(null);
    setWeights(current => ({ ...current, [exerciseId]: [...(current[exerciseId] ?? []).slice(0, count - 1), weight.kg] }));
    setDone(current => ({ ...current, [exerciseId]: count })); if (doneSets + 1 < totalSets) startRest(restLength); else { setRest(null); setRestOver(false); }
  };
  const undoSet = (exerciseId: number, count: number) => { setDone(current => ({ ...current, [exerciseId]: count - 1 })); setWeights(current => ({ ...current, [exerciseId]: (current[exerciseId] ?? []).slice(0, count - 1) })); };
  const finish = async () => {
    setSaving(true);
    try {
      const logged = completedExercises(routine.exercises, done, weights);
      const records = newRecords(logged, bests.data ?? []);
      const first = records[0];
      const { queued } = await finishSession(routine.id, routine.name, logged, notes); void queryClient.invalidateQueries({ queryKey: ['progress'] });
      notice(queued ? 'Workout saved on this device. It will sync when you reconnect.' : first ? `Workout logged. New personal best: ${first.name} ${formatWeight(first.kg, units)}${records.length > 1 ? ` and ${records.length - 1} more` : ''}!` : 'Workout logged. Great work!'); await navigate({ to: '/progress' });
    }
    catch { notice('Your workout could not be saved on this device. Check that browser storage is available and try again. Your completed sets are still here.'); setSaving(false); }
  };
  return <><PageIntro eyebrow="WORKOUT IN PROGRESS" title={routine.name} description="Enter the weight you lift, complete each set, rest, then go again."><Button component={Link} to="/my-workout" variant="outlined" startIcon={<ArrowLeft size={17} />}>Back</Button></PageIntro>
    <section className="panel rest-panel" aria-label="Rest timer"><div className="rest-head"><span className="stat-icon"><Timer size={21} /></span><div><h2>{rest ? 'Rest' : restOver ? 'Rest over — go again!' : 'Rest timer'}</h2><p>{rest ? 'Breathe. Your next set starts soon.' : 'Starts by itself each time you complete a set.'}</p></div><strong className="rest-clock" role="timer" aria-label="Rest time left">{formatClock(rest ? remaining : restLength)}</strong></div>
      <LinearProgress variant="determinate" value={rest ? Math.min(100, (remaining / rest.length) * 100) : 0} aria-label="Rest progress" />
      <span className="sr-only" role="status">{restOver ? 'Rest over. Start your next set.' : ''}</span>
      <div className="rest-controls"><ToggleButtonGroup exclusive size="small" value={restLength} onChange={(_event, value: number | null) => { if (value) setRestLength(value); }} aria-label="Rest length">{REST_CHOICES.map(seconds => <ToggleButton key={seconds} value={seconds} aria-label={`${seconds} seconds rest`}>{seconds}s</ToggleButton>)}</ToggleButtonGroup>
        <div>{rest ? <><Button onClick={() => setRest(current => current ? { endsAt: current.endsAt + 15000, length: current.length + 15 } : current)}>+15s</Button><Button onClick={() => { setRest(null); setRestOver(false); }}>Skip rest</Button></> : <Button onClick={() => startRest(restLength)}>Start rest</Button>}</div></div></section>
    <div className="session-list">{routine.exercises.map((item, index) => { const count = Math.min(done[item.exercise.id] ?? 0, item.sets); const complete = count >= item.sets;
      const best = bests.data?.find(b => b.name === item.exercise.name);
      const used = (weights[item.exercise.id] ?? []).slice(0, count);
      // The box starts with the weight from last time, so most sets only need one tap.
      const weightText = typed[item.exercise.id] ?? (best ? String(Math.round(toDisplayWeight(best.lastKg, units) * 100) / 100) : '');
      return <div className={`panel session-card ${complete ? 'complete' : ''}`} key={item.exercise.id}>
      <span className="row-number">{String(index + 1).padStart(2, '0')}</span>
      <div className="session-name"><Link to="/exercise/$id" params={{ id: String(item.exercise.id) }}>{item.exercise.name}</Link><span>{item.sets} sets × {item.reps} reps · {item.exercise.group}</span>{best && <span className="session-best">Best {formatWeight(best.bestKg, units)} · last time {formatWeight(best.lastKg, units)}</span>}{used.some(kg => kg !== null) && <span className="session-logged">This workout: {used.map(kg => kg === null ? '–' : formatWeight(kg, units)).join(', ')}</span>}{weightError?.id === item.exercise.id && <span className="session-error" role="alert">{weightError.message}</span>}<LinearProgress variant="determinate" value={(count / item.sets) * 100} aria-label={`Progress for ${item.exercise.name}`} /></div>
      <span className="session-count">{count} / {item.sets}<small>sets done</small></span>
      <div className="session-actions">{!complete && <TextField className="weight-field" label={`Weight (${weightUnit(units)})`} value={weightText} error={weightError?.id === item.exercise.id} onChange={event => { setTyped(current => ({ ...current, [item.exercise.id]: event.target.value })); setWeightError(null); }} slotProps={{ htmlInput: { inputMode: 'decimal', 'aria-label': `Weight for ${item.exercise.name} in ${weightUnit(units)}` } }} />}{count > 0 && <IconButton aria-label={`Undo last set of ${item.exercise.name}`} onClick={() => undoSet(item.exercise.id, count)}><Undo2 size={17} /></IconButton>}<Button variant={complete ? 'text' : 'contained'} disabled={complete} startIcon={<Check size={16} />} onClick={() => completeSet(item.exercise.id, count + 1, weightText)} aria-label={complete ? `${item.exercise.name} complete` : `Complete set ${count + 1} of ${item.exercise.name}`}>{complete ? 'Complete' : `Complete set ${count + 1}`}</Button></div>
    </div>; })}</div>
    <section className="panel session-notes" aria-label="Workout notes"><h2>Workout notes</h2><p>How did this session feel? What would you improve next time?</p><TextField fullWidth multiline minRows={3} label="Session note (optional)" placeholder="Felt strong today. Next time, focus on a slower lowering phase." value={notes} disabled={saving} onChange={event => setNotes(event.target.value)} error={Boolean(noteError)} helperText={noteError ?? `${notes.trim().length} / ${MAX_NOTE_LENGTH} characters · Saved when you finish your workout.`} /></section>
    <div className="panel session-footer"><span><strong>{doneSets} of {totalSets}</strong> sets done<span> · Only completed sets are logged · weight is optional</span></span><Button variant="contained" disabled={!doneSets || saving || !ready || Boolean(noteError)} startIcon={<Flag size={17} />} onClick={() => void finish()}>{saving ? 'Logging…' : 'Finish workout'}</Button></div>
  </>;
}
