import { createFileRoute, Link, useNavigate } from '@tanstack/react-router';
import { useServerFn } from '@tanstack/react-start';
import { useMutation } from '@tanstack/react-query';
import { useState, type FormEvent } from 'react';
import { Alert, Button, Chip, CircularProgress } from '@mui/material';
import { Check, RefreshCw, Sparkles, Wand2 } from 'lucide-react';
import { pageHead } from '@/lib/metadata';
import { PageIntro } from '@/components/fittrack/Layout';
import { useWorkout } from '@/components/fittrack/WorkoutProvider';
import { EQUIPMENT, FOCUSES, GOALS, LEVELS, MINUTES, type CoachInput } from '@/lib/coach';
import { suggestWorkout } from '@/lib/coach.functions';

export const Route = createFileRoute('/coach')({
  head: () => pageHead('AI Coach — FitTrack', 'Get a suggested workout routine built by AI from real exercises that match your goal, level and equipment.'),
  component: Coach,
});

/** A row of chips where the chosen ones are highlighted. */
function Choices<T extends string | number>({ label, options, selected, onPick, text }: { label: string; options: readonly T[]; selected: readonly T[]; onPick: (value: T) => void; text?: (value: T) => string }) {
  return <div className="choice-row" role="group" aria-label={label}><span>{label}</span><div>{options.map(option => { const on = selected.includes(option); return <Chip key={option} className={`choice-chip ${on ? 'selected' : ''}`} label={text ? text(option) : option} icon={on ? <Check size={13} /> : undefined} aria-pressed={on} onClick={() => onPick(option)} />; })}</div></div>;
}

function Coach() {
  const { ready, draft, setDraft, setDraftName, notice } = useWorkout();
  const navigate = useNavigate();
  const [input, setInput] = useState<CoachInput>({ goal: 'General fitness', level: 'Beginner', focus: 'Full body', minutes: 30, equipment: [] });
  const runSuggest = useServerFn(suggestWorkout);
  const suggest = useMutation({ mutationFn: (data: CoachInput) => runSuggest({ data }) });
  const result = suggest.data;
  const submit = (event: FormEvent<HTMLFormElement>) => { event.preventDefault(); if (!suggest.isPending) suggest.mutate(input); };
  const useRoutine = () => {
    if (!result?.ok) return;
    setDraft(result.suggestion.exercises.map(e => ({ exercise: e.exercise, sets: e.sets, reps: e.reps })));
    setDraftName(result.suggestion.name);
    notice('Suggestion loaded. Adjust it if you like, then save.');
    void navigate({ to: '/my-workout' });
  };

  return <>
    <PageIntro eyebrow="A ROUTINE MADE FOR YOU" title="AI coach" description="Tell the coach what you have and what you want. It builds a routine from real exercises."><Chip className="intro-chip" icon={<Sparkles size={15} />} label="AI suggestions" /></PageIntro>
    <div className="brief-grid">
      <form className="panel brief-review" onSubmit={submit}>
        <div className="section-heading"><div><h2>About your training</h2><p>Bodyweight exercises are always included.</p></div><Wand2 size={24} /></div>
        <Choices label="Goal" options={GOALS} selected={[input.goal]} onPick={goal => setInput({ ...input, goal })} />
        <Choices label="Fitness level" options={LEVELS} selected={[input.level]} onPick={level => setInput({ ...input, level })} />
        <Choices label="Focus" options={FOCUSES} selected={[input.focus]} onPick={focus => setInput({ ...input, focus })} />
        <Choices label="Time" options={MINUTES} selected={[input.minutes]} onPick={minutes => setInput({ ...input, minutes })} text={m => `${m} min`} />
        <Choices label="Equipment you have" options={EQUIPMENT.map(e => e.id)} selected={input.equipment} onPick={id => setInput({ ...input, equipment: input.equipment.includes(id) ? input.equipment.filter(e => e !== id) : [...input.equipment, id] })} text={id => EQUIPMENT.find(e => e.id === id)?.label ?? ''} />
        <div className="brief-actions"><small>Your choices are sent to an AI model. They are not saved in FitTrack.</small><Button type="submit" variant="contained" disabled={suggest.isPending || !ready} startIcon={<Sparkles size={17} />}>{suggest.isPending ? 'Thinking…' : 'Suggest a routine'}</Button></div>
      </form>
      <section className="panel brief-feedback" aria-live="polite" aria-label="Suggested routine">
        <div className="section-heading"><div><h2>Suggested routine{result?.ok && <span className="section-count">{result.suggestion.exercises.length} exercises</span>}</h2><p>Written by AI using real wger exercises. Check each move suits you before training.</p></div><Sparkles size={24} /></div>
        {suggest.isPending ? <div className="loading-state brief-loading"><CircularProgress /><p>Choosing exercises for you… this can take up to a minute.</p></div>
          : suggest.isError ? <Alert severity="error">The suggestion could not be completed. Make sure you are online, then try again.</Alert>
          : !result ? <div className="empty-state"><Wand2 size={34} /><h3>Your routine will appear here</h3><p>Pick your goal, level and equipment, then choose “Suggest a routine”.</p></div>
          : !result.ok ? <Alert severity="error">{result.error}</Alert>
          : <>
            <h3 className="suggestion-name">{result.suggestion.name}</h3>
            <p className="suggestion-summary">{result.suggestion.summary}</p>
            <ol className="suggestion-list">{result.suggestion.exercises.map((e, index) => <li key={e.exercise.id}><span className="row-number">{String(index + 1).padStart(2, '0')}</span><div><Link to="/exercise/$id" params={{ id: String(e.exercise.id) }}>{e.exercise.name}</Link><span>{e.exercise.group}{e.exercise.equipment.length ? ` · ${e.exercise.equipment.join(', ')}` : ''}</span><p>{e.why}</p></div><strong>{e.sets} × {e.reps}</strong></li>)}</ol>
            {draft.length > 0 && <small className="suggestion-note">Using this routine replaces the workout you are currently building.</small>}
            <div className="brief-actions"><Button type="button" startIcon={<RefreshCw size={15} />} onClick={() => suggest.mutate(input)}>Suggest another</Button><Button type="button" variant="contained" onClick={useRoutine}>Use this routine</Button></div>
          </>}
      </section>
    </div>
  </>;
}
