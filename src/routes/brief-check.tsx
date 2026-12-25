import { createFileRoute } from '@tanstack/react-router';
import { useServerFn } from '@tanstack/react-start';
import { useMutation } from '@tanstack/react-query';
import { useState, type ChangeEvent, type FormEvent } from 'react';
import { Alert, Button, Chip, CircularProgress, TextField } from '@mui/material';
import { ClipboardCheck, Sparkles, TriangleAlert, CircleCheck, Lightbulb, FileText } from 'lucide-react';
import { pageHead } from '@/lib/metadata';
import { BRIEF_MAX, REQUEST_MAX, EXAMPLE_BRIEF, EXAMPLE_REQUEST, COMPATIBLE_REQUEST, validateBriefCheck } from '@/lib/brief-check';
import { checkBrief } from '@/lib/brief-check.functions';
import { PageIntro } from '@/components/fittrack/Layout';
import { useWorkout } from '@/components/fittrack/WorkoutProvider';

export const Route = createFileRoute('/brief-check')({
  head: () => pageHead('Brief Check — FitTrack', 'Paste an assignment brief and an app request to see where they conflict, explained by AI.'),
  component: BriefCheck,
});

type Change = ChangeEvent<HTMLInputElement | HTMLTextAreaElement>;

function BriefCheck() {
  const { ready } = useWorkout();
  const [brief, setBrief] = useState('');
  const [request, setRequest] = useState('');
  const [inputError, setInputError] = useState('');
  const runCheck = useServerFn(checkBrief);
  const check = useMutation({ mutationFn: (input: { brief: string; request: string }) => runCheck({ data: input }) });
  const result = check.data;

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const problem = validateBriefCheck(brief, request);
    setInputError(problem ?? '');
    if (problem || check.isPending) return;
    check.mutate({ brief: brief.trim(), request: request.trim() });
  };

  return <>
    <PageIntro eyebrow="CHECK BEFORE YOU BUILD" title="Brief check" description="See where an app request clashes with what the assignment asks for."><Chip className="intro-chip" icon={<Sparkles size={15} />} label="AI feedback" /></PageIntro>
    <div className="brief-grid">
      <form className="panel brief-review" onSubmit={submit} noValidate>
        <div className="section-heading"><div><h2>Assignment review</h2><p>Paste the brief, then the app request you want to check against it.</p></div><FileText size={24} /></div>
        <TextField fullWidth multiline minRows={8} maxRows={16} label="Assignment brief" placeholder="Paste the requirements from your assignment here…" value={brief} disabled={check.isPending} onChange={(e: Change) => { setBrief(e.target.value); setInputError(''); check.reset(); }} helperText={`${brief.length.toLocaleString('en')} / ${BRIEF_MAX.toLocaleString('en')} characters`} />
        <TextField fullWidth multiline minRows={3} maxRows={8} label="App request" placeholder="e.g. Build me an iPhone and Android app for my assignment." value={request} disabled={check.isPending} onChange={(e: Change) => { setRequest(e.target.value); setInputError(''); check.reset(); }} helperText={`${request.length.toLocaleString('en')} / ${REQUEST_MAX.toLocaleString('en')} characters`} />
        {inputError && <Alert severity="warning">{inputError}</Alert>}
        <Alert severity="info">This sample summarises the FitTrack assignment, including its original tool requirements. It is not a description of the tools this app uses.</Alert>
        <div className="brief-actions"><Button type="button" disabled={check.isPending} onClick={() => { setBrief(EXAMPLE_BRIEF); setRequest(EXAMPLE_REQUEST); setInputError(''); check.reset(); }}>Load conflicting sample</Button><Button type="button" disabled={check.isPending} onClick={() => { setBrief(EXAMPLE_BRIEF); setRequest(COMPATIBLE_REQUEST); setInputError(''); check.reset(); }}>Load compatible sample</Button><Button type="submit" variant="contained" disabled={check.isPending || !ready} startIcon={<ClipboardCheck size={17} />}>{check.isPending ? 'Checking…' : 'Check for conflicts'}</Button></div>
        <small>Your texts are sent to an AI model to create the feedback. They are not saved in FitTrack.</small>
      </form>
      <section className="panel brief-feedback" aria-live="polite" aria-label="AI feedback">
        <div className="section-heading"><div><h2>AI feedback{result?.ok && <span className="section-count">{result.feedback.conflicts.length} {result.feedback.conflicts.length === 1 ? 'conflict' : 'conflicts'}</span>}</h2><p>Written by AI. Always confirm with your tutor or the brief itself.</p></div><Sparkles size={24} /></div>
        {check.isPending ? <div className="loading-state brief-loading"><CircularProgress /><p>Comparing the request with the brief… this can take up to a minute.</p></div>
          : check.isError ? <Alert severity="error">The check could not be completed. Make sure you are online, then try again.</Alert>
          : !result ? <div className="empty-state"><ClipboardCheck size={34} /><h3>Feedback will appear here</h3><p>Fill in the assignment review and choose “Check for conflicts”.</p></div>
          : !result.ok ? <Alert severity="error">{result.error}</Alert>
          : <>
            <div className={`brief-verdict ${result.feedback.conflicts.length ? 'has-conflicts' : ''}`}>{result.feedback.conflicts.length ? <TriangleAlert size={20} /> : <CircleCheck size={20} />}<p>{result.feedback.summary}</p></div>
            <div className="brief-matches"><h3>Requirements explained</h3><dl>{result.feedback.requirements.map((item, index) => <div key={index}><dt><strong>{item.requirement}</strong></dt><dd>{item.explanation}</dd></div>)}</dl></div>
            {result.feedback.conflicts.length > 0 && <ol className="conflict-list">{result.feedback.conflicts.map((c, index) => <li key={index} className="conflict-card">
              <span className={`conflict-severity ${c.severity}`}>{c.severity === 'blocking' ? 'Cannot both be true' : 'Needs care'}</span>
              <dl><dt>The brief asks for</dt><dd>{c.requirement}</dd><dt>The request asks for</dt><dd>{c.request}</dd></dl>
              <p>{c.explanation}</p>
              <p className="conflict-suggestion"><Lightbulb size={15} />{c.suggestion}</p>
            </li>)}</ol>}
            {result.feedback.matches.length > 0 && <div className="brief-matches"><h3>Already fits the brief</h3><ul>{result.feedback.matches.map((m, index) => <li key={index}><CircleCheck size={14} />{m}</li>)}</ul></div>}
          </>}
      </section>
    </div>
  </>;
}
