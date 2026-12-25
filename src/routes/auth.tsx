import { createFileRoute, Link } from '@tanstack/react-router';
import { useState, type ChangeEvent, type FormEvent } from 'react';
import { z } from 'zod';
import { Alert, Button, Tab, Tabs, TextField } from '@mui/material';
import { LovableMark } from '@lovable.dev/cloud-auth-js/react';
import { LogOut, MailCheck } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { lovable } from '@/integrations/lovable/index';
import { pageHead } from '@/lib/metadata';
import { authErrorMessage, hasWaitingChanges, MAX_NAME_LENGTH, MIN_PASSWORD_LENGTH, readyToSwitchAccount, validateCredentials, WAITING_MESSAGE, type AuthMode } from '@/lib/account';
import { syncPendingChanges } from '@/lib/progress';
import { PageIntro } from '@/components/fittrack/Layout';
import { useWorkout } from '@/components/fittrack/WorkoutProvider';
import { useAppearance } from '@/components/fittrack/AppearanceProvider';
import { useLogOut } from '@/components/fittrack/AccountControl';

const MODES: readonly AuthMode[] = ['login', 'signup', 'forgot'];
export const Route = createFileRoute('/auth')({
  validateSearch: z.object({ mode: z.string().optional() }),
  head: () => pageHead('Log In or Sign Up — FitTrack', 'Create a FitTrack account or log in to keep your routines, favourites and workout history with you.'),
  component: AuthPage,
});
type Typed = ChangeEvent<HTMLInputElement | HTMLTextAreaElement>;
// Google's own logo; its colours and shape must stay exactly as Google publishes them.
function GoogleLogo() { return <svg aria-hidden="true" className="provider-mark" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path fill="#4285F4" d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z" /><path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z" /><path fill="#FBBC05" d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z" /><path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z" /></svg>; }

function AuthPage() {
  const search = Route.useSearch();
  const navigate = Route.useNavigate();
  const mode: AuthMode = MODES.find(m => m === search.mode) ?? 'login';
  const { account, ready, notice, saveDisplayName } = useWorkout();
  const { mode: theme } = useAppearance();
  const [email, setEmail] = useState(''); const [password, setPassword] = useState(''); const [name, setName] = useState('');
  const [error, setError] = useState(''); const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState<{ kind: 'confirm' | 'reset'; email: string } | null>(null);
  const go = (next: AuthMode) => { setError(''); setSent(null); void navigate({ to: '.', search: next === 'login' ? {} : { mode: next } }); };
  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const invalid = validateCredentials(mode, { email, password, name });
    setError(invalid ?? ''); if (invalid) return;
    const address = email.trim();
    setBusy(true);
    try {
      if (mode === 'forgot') {
        const result = await supabase.auth.resetPasswordForEmail(address, { redirectTo: `${window.location.origin}/reset-password` });
        if (result.error) throw result.error;
        setSent({ kind: 'reset', email: address }); return;
      }
      if (mode === 'signup') {
        const { data } = await supabase.auth.getSession();
        if (data.session?.user.is_anonymous) {
          // Signing up keeps the guest's own space, so routines, favourites and history come along.
          const result = await supabase.auth.updateUser({ email: address, password }, { emailRedirectTo: window.location.origin });
          if (result.error) throw result.error;
          await saveDisplayName(name);
        } else {
          const result = await supabase.auth.signUp({ email: address, password, options: { emailRedirectTo: window.location.origin, data: { display_name: name.trim() } } });
          if (result.error) throw result.error;
        }
        setPassword(''); setSent({ kind: 'confirm', email: address }); return;
      }
      if (!(await readyToSwitchAccount())) { setError(WAITING_MESSAGE); return; }
      const result = await supabase.auth.signInWithPassword({ email: address, password });
      if (result.error) throw result.error;
      notice('You are logged in.');
      void navigate({ to: '/' });
    } catch (problem) { setError(authErrorMessage(problem)); }
    finally { setBusy(false); }
  };
  const social = async (provider: 'google' | 'lovable') => {
    setError('');
    // Checked without waiting, so the browser still allows the sign-in window to open.
    if (hasWaitingChanges()) { setError(WAITING_MESSAGE); void syncPendingChanges(); return; }
    const result = await lovable.auth.signInWithOAuth(provider, { redirect_uri: window.location.origin });
    if (result.error) { setError(`Could not continue with ${provider === 'google' ? 'Google' : 'Lovable'}. Please try again.`); return; }
    if (result.redirected) return;
    notice('You are logged in.');
    void navigate({ to: '/' });
  };
  if (account) return <><PageIntro eyebrow="YOUR ACCOUNT" title="You’re logged in." description="Your routines, favourites and workout history are saved to your account." /><SignedIn /></>;
  return <><PageIntro eyebrow="YOUR ACCOUNT" title={mode === 'signup' ? 'Create your account.' : mode === 'forgot' ? 'Reset your password.' : 'Welcome back.'} description="An account is optional. It keeps your routines, favourites and workout history with you on any device." />
    <section className="panel auth-panel" aria-label="Account">
      {mode !== 'forgot' && <Tabs value={mode} onChange={(_event, value: AuthMode) => go(value)} variant="fullWidth" aria-label="Log in or sign up"><Tab value="login" label="Log in" /><Tab value="signup" label="Sign up" /></Tabs>}
      {sent ? <div className="auth-sent" role="status"><MailCheck size={30} /><h2>Check your email</h2><p>{sent.kind === 'confirm' ? <>We sent a confirmation link to <strong>{sent.email}</strong>. Open it to finish creating your account. Everything saved on this device stays as it is.</> : <>If <strong>{sent.email}</strong> has an account, a link to choose a new password is on its way.</>}</p><Button onClick={() => go('login')}>Back to log in</Button></div>
        : <form className="auth-form" onSubmit={(event: FormEvent<HTMLFormElement>) => void submit(event)} noValidate>
          {mode === 'signup' && <TextField label="Display name" autoComplete="name" value={name} onChange={(e: Typed) => setName(e.target.value)} helperText="Shown in your account menu." slotProps={{ htmlInput: { maxLength: MAX_NAME_LENGTH } }} required />}
          <TextField label="Email" type="email" autoComplete="email" value={email} onChange={(e: Typed) => setEmail(e.target.value)} required />
          {mode !== 'forgot' && <TextField label="Password" type="password" autoComplete={mode === 'signup' ? 'new-password' : 'current-password'} value={password} onChange={(e: Typed) => setPassword(e.target.value)} helperText={mode === 'signup' ? `At least ${MIN_PASSWORD_LENGTH} characters.` : ' '} required />}
          {error && <Alert severity="error">{error}</Alert>}
          <Button type="submit" variant="contained" size="large" disabled={busy || (mode === 'signup' && !ready)}>{busy ? 'Please wait…' : mode === 'signup' ? 'Create account' : mode === 'forgot' ? 'Send reset link' : 'Log in'}</Button>
          {mode === 'login' && <Button onClick={() => go('forgot')}>Forgot your password?</Button>}
          {mode === 'forgot' && <Button onClick={() => go('login')}>Back to log in</Button>}
          {mode === 'login' && <p className="auth-note">New here? Choose <strong>Sign up</strong> to keep the workouts already saved on this device. Logging in to an existing account shows that account’s workouts instead.</p>}
          {mode === 'signup' && <p className="auth-note">Your routines, favourites and workout history on this device move into your new account.</p>}
        </form>}
      {mode !== 'forgot' && !sent && <><div className="auth-divider">or</div>
        <div className="provider-buttons">
          <Button className="provider-button google-button" data-mode={theme} onClick={() => void social('google')}><GoogleLogo />Continue with Google</Button>
          <Button className="provider-button" variant="outlined" onClick={() => void social('lovable')}><LovableMark className="provider-mark" />Continue with Lovable</Button>
        </div>
        <p className="auth-note">Continuing with Google or Lovable opens that account’s own workouts.</p></>}
    </section></>;
}

/** Shown instead of the forms once logged in: who you are, a name you can change, and Log out. */
function SignedIn() {
  const { account, saveDisplayName, notice, ready } = useWorkout();
  const logOut = useLogOut();
  const [name, setName] = useState(account?.name ?? ''); const [saving, setSaving] = useState(false);
  if (!account) return null;
  const submit = async (event: FormEvent<HTMLFormElement>) => { event.preventDefault(); setSaving(true); if (await saveDisplayName(name)) notice('Display name saved.'); setSaving(false); };
  return <section className="panel auth-panel" aria-label="Account">
    <p className="auth-note">Logged in as <strong>{account.email}</strong></p>
    <form className="auth-form" onSubmit={(event: FormEvent<HTMLFormElement>) => void submit(event)} noValidate>
      <TextField label="Display name" autoComplete="name" value={name} onChange={(e: Typed) => setName(e.target.value)} slotProps={{ htmlInput: { maxLength: MAX_NAME_LENGTH } }} />
      <Button type="submit" variant="outlined" disabled={saving || !ready || name.trim() === account.name}>{saving ? 'Saving…' : 'Save display name'}</Button>
    </form>
    <div className="auth-actions"><Button component={Link} to="/" variant="contained">Go to exercise library</Button><Button color="error" startIcon={<LogOut size={17} />} onClick={() => void logOut()}>Log out</Button></div>
  </section>;
}
