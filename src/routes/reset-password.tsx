import { createFileRoute, createLink } from '@tanstack/react-router';
import { useState, type ChangeEvent, type FormEvent } from 'react';
import { Alert, Button, CircularProgress, TextField } from '@mui/material';
import { supabase } from '@/integrations/supabase/client';
import { pageHead } from '@/lib/metadata';
import { authErrorMessage, MIN_PASSWORD_LENGTH, validatePassword } from '@/lib/account';
import { PageIntro } from '@/components/fittrack/Layout';
import { useWorkout } from '@/components/fittrack/WorkoutProvider';

export const Route = createFileRoute('/reset-password')({ head: () => pageHead('Choose a New Password — FitTrack', 'Set a new password for your FitTrack account.'), component: ResetPassword });
// A Material UI button that navigates like a link, with checked search values.
const ButtonLink = createLink(Button);
type Typed = ChangeEvent<HTMLInputElement | HTMLTextAreaElement>;
function ResetPassword() {
  // The link in the reset email logs its owner in; a guest reaching this page has no valid link.
  const { account, ready, notice } = useWorkout();
  const navigate = Route.useNavigate();
  const [password, setPassword] = useState(''); const [again, setAgain] = useState(''); const [error, setError] = useState(''); const [busy, setBusy] = useState(false);
  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const invalid = validatePassword(password) ?? (password === again ? null : 'The two passwords do not match.');
    setError(invalid ?? ''); if (invalid) return;
    setBusy(true);
    const result = await supabase.auth.updateUser({ password });
    setBusy(false);
    if (result.error) { setError(authErrorMessage(result.error)); return; }
    notice('Your new password is saved.');
    void navigate({ to: '/' });
  };
  return <><PageIntro eyebrow="YOUR ACCOUNT" title="Choose a new password." description="Pick something you’ll remember and haven’t used here before." />
    <section className="panel auth-panel" aria-label="New password">
      {!ready ? <p className="auth-note"><CircularProgress size={16} /> Checking your reset link…</p>
        : !account ? <><Alert severity="warning">This reset link is no longer valid. Request a new one to continue.</Alert><ButtonLink to="/auth" search={{ mode: 'forgot' }} variant="contained">Request a new link</ButtonLink></>
        : <form className="auth-form" onSubmit={(event: FormEvent<HTMLFormElement>) => void submit(event)} noValidate>
          <p className="auth-note">Account: <strong>{account.email}</strong></p>
          <TextField label="New password" type="password" autoComplete="new-password" value={password} onChange={(e: Typed) => setPassword(e.target.value)} helperText={`At least ${MIN_PASSWORD_LENGTH} characters.`} required />
          <TextField label="Repeat new password" type="password" autoComplete="new-password" value={again} onChange={(e: Typed) => setAgain(e.target.value)} required />
          {error && <Alert severity="error">{error}</Alert>}
          <Button type="submit" variant="contained" size="large" disabled={busy}>{busy ? 'Saving…' : 'Save new password'}</Button>
        </form>}
    </section></>;
}
