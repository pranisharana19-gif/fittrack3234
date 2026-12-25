import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import type { User } from '@supabase/supabase-js';
import { supabase } from '@/integrations/supabase/client';
import type { Json } from '@/integrations/supabase/types';
import { addExercise, validateRoutine, type Exercise, type WorkoutExercise } from '@/lib/exercises';
import { Alert, Snackbar } from '@mui/material';
import { UNIT_LABELS, type UnitSystem } from '@/lib/units';
import { claimLocalData, FAVOURITES_KEY, readLocalList, writeLocalList } from '@/lib/local-store';
import { memberEmail, validateDisplayName, type Account } from '@/lib/account';
export type Routine = { id: string; name: string; exercises: WorkoutExercise[] };
export type ThemeMode = 'light' | 'dark';
type Context = { favourites: Exercise[]; routines: Routine[]; draft: WorkoutExercise[]; setDraft: React.Dispatch<React.SetStateAction<WorkoutExercise[]>>; draftName: string; setDraftName: (name: string) => void; add: (e: Exercise) => void; toggleFavourite: (e: Exercise) => Promise<void>; save: (name: string, id?: string) => Promise<boolean>; removeRoutine: (id: string) => Promise<void>; ready: boolean; units: UnitSystem; unitsBusy: boolean; changeUnits: (units: UnitSystem) => Promise<void>; themeMode: ThemeMode; themeBusy: boolean; changeTheme: (mode: ThemeMode) => Promise<void>; notice: (text: string) => void; account: Account | null; identityChanged: (user: User | null) => boolean; saveDisplayName: (name: string) => Promise<boolean> };
const WorkoutContext = createContext<Context | null>(null);
export function WorkoutProvider({ children }: { children: ReactNode }) {
  const [favourites, setFavourites] = useState<Exercise[]>([]);
  const [routines, setRoutines] = useState<Routine[]>([]);
  const [draft, setDraft] = useState<WorkoutExercise[]>([]);
  // The name typed for the routine being built; it stays while you browse for exercises.
  const [draftName, setDraftName] = useState('');
  const [ready, setReady] = useState(false);
  const [units, setUnits] = useState<UnitSystem>('metric');
  const [unitsBusy, setUnitsBusy] = useState(false);
  const [themeMode, setThemeMode] = useState<ThemeMode>('dark');
  const [themeBusy, setThemeBusy] = useState(false);
  const [userId, setUserId] = useState('');
  const [message, setMessage] = useState('');
  const [failure, setFailure] = useState('');
  // Accounts are optional. `email` is set only for someone who signed up; a guest has none.
  const [email, setEmail] = useState<string | null>(null);
  const [displayName, setDisplayName] = useState('');
  const [reload, setReload] = useState(0);
  const knownUser = useRef<string | null>(null);
  const startingGuest = useRef(false);
  // Called by AccountSync when someone logs in, logs out or confirms their email. True means a different person.
  const identityChanged = useCallback((user: User | null) => {
    setEmail(memberEmail(user));
    const id = user?.id ?? '';
    if (startingGuest.current || knownUser.current === id) { knownUser.current = id; return false; }
    knownUser.current = id;
    claimLocalData(id);
    setReady(false); setUserId(''); setRoutines([]); setFavourites([]); setDraft([]); setDraftName(''); setDisplayName('');
    setReload(count => count + 1);
    return true;
  }, []);
  useEffect(() => {
    let active = true; let loaded = false; let busy = false;
    // Show the favourites kept in localStorage straight away; the Cloud answer below replaces them.
    setFavourites(readLocalList<Exercise>(FAVOURITES_KEY));
    async function load() {
      if (busy || loaded) return;
      busy = true;
      try {
        const { data: session } = await supabase.auth.getSession();
        let user = session.session?.user;
        if (!user) { startingGuest.current = true; try { const result = await supabase.auth.signInAnonymously(); if (result.error) throw result.error; user = result.data.user ?? undefined; } finally { startingGuest.current = false; } }
        if (!user) throw new Error('Session unavailable');
        knownUser.current = user.id;
        if (claimLocalData(user.id) && active) setFavourites([]);
        const [saved, liked, preferences, profile] = await Promise.all([supabase.from('workout_routines').select('*').order('created_at', { ascending: false }), supabase.from('favourite_exercises').select('exercise'), supabase.from('user_preferences').select('unit_system, theme_mode').maybeSingle(), supabase.from('profiles').select('display_name').maybeSingle()]);
        if (saved.error || liked.error || preferences.error || profile.error) throw saved.error || liked.error || preferences.error || profile.error;
        if (active) { setUserId(user.id); setEmail(memberEmail(user)); setDisplayName(profile.data?.display_name ?? ''); setRoutines(saved.data.map(r => ({ id: r.id, name: r.name, exercises: r.exercises as unknown as WorkoutExercise[] }))); const cloudFavourites = liked.data.map(r => r.exercise as unknown as Exercise); setFavourites(cloudFavourites); writeLocalList(FAVOURITES_KEY, cloudFavourites); setUnits(preferences.data?.unit_system === 'imperial' ? 'imperial' : 'metric'); setThemeMode(preferences.data?.theme_mode === 'light' ? 'light' : 'dark'); setFailure(''); setReady(true); }
        loaded = true;
      } catch { if (active) setFailure('Personal saves are unavailable. Check your connection and refresh to try again.'); }
      finally { busy = false; }
    }
    void load();
    // Coming back online reconnects the personal space without a manual refresh.
    const retry = () => { void load(); };
    window.addEventListener('online', retry);
    return () => { active = false; window.removeEventListener('online', retry); };
  }, [reload]);
  const add = (exercise: Exercise) => { setDraft(current => addExercise(current, exercise)); setMessage(`${exercise.name} is in your workout.`); };
  const toggleFavourite = async (exercise: Exercise) => {
    if (!ready) { setMessage('Wait for personal saves to connect, then try again.'); return; }
    const exists = favourites.some(e => e.id === exercise.id);
    const result = exists ? await supabase.from('favourite_exercises').delete().eq('exercise_id', exercise.id).eq('user_id', userId) : await supabase.from('favourite_exercises').insert({ user_id: userId, exercise_id: exercise.id, exercise: exercise as unknown as NonNullable<Json> });
    if (result.error) { setMessage('Your favourite could not be saved. Try again.'); return; }
    const next = exists ? favourites.filter(e => e.id !== exercise.id) : [...favourites, exercise];
    setFavourites(next); writeLocalList(FAVOURITES_KEY, next);
    setMessage(exists ? 'Removed from favourites.' : 'Added to favourites.');
  };
  const changeUnits = async (next: UnitSystem) => {
    if (next === units || unitsBusy || themeBusy) return;
    if (!ready) { setMessage('Wait for your personal space to connect, then choose units.'); return; }
    setUnitsBusy(true);
    const { error } = await supabase.from('user_preferences').upsert({ user_id: userId, unit_system: next, theme_mode: themeMode, updated_at: new Date().toISOString() }, { onConflict: 'user_id' });
    setUnitsBusy(false);
    if (error) { setMessage('Your unit choice could not be saved. Please try again.'); return; }
    setUnits(next); setMessage(`Units set to ${UNIT_LABELS[next]}.`);
  };
  const changeTheme = async (next: ThemeMode) => {
    if (next === themeMode || themeBusy || unitsBusy) return;
    if (!ready) { setMessage('Wait for your personal space to connect, then choose a theme.'); return; }
    setThemeBusy(true);
    try {
      const { error } = await supabase.from('user_preferences').upsert({ user_id: userId, unit_system: units, theme_mode: next, updated_at: new Date().toISOString() }, { onConflict: 'user_id' });
      if (error) throw error;
      setThemeMode(next);
    } catch { setMessage('Your theme choice could not be saved. Please try again.'); }
    finally { setThemeBusy(false); }
  };
  const saveDisplayName = async (name: string) => {
    const invalid = validateDisplayName(name);
    if (invalid) { setMessage(invalid); return false; }
    if (!ready) { setMessage('Wait for your personal space to connect, then try again.'); return false; }
    const { error } = await supabase.from('profiles').upsert({ id: userId, display_name: name.trim(), updated_at: new Date().toISOString() }, { onConflict: 'id' });
    if (error) { setMessage('Your display name could not be saved. Please try again.'); return false; }
    setDisplayName(name.trim()); return true;
  };
  const account = useMemo(() => email === null ? null : { email, name: displayName }, [email, displayName]);
  const save = async (name: string, id?: string) => {
    const validation = validateRoutine(name, draft);
    if (validation) { setMessage(validation); return false; }
    if (!ready) { setMessage('Personal saves are not connected yet.'); return false; }
    const values = { name: name.trim(), exercises: draft as unknown as NonNullable<Json>, user_id: userId };
    const result = id ? await supabase.from('workout_routines').update(values).eq('id', id).eq('user_id', userId).select().single() : await supabase.from('workout_routines').insert(values).select().single();
    if (result.error) { setMessage('Your routine could not be saved. Please try again.'); return false; }
    const routine = { id: result.data.id, name: result.data.name, exercises: [...draft] };
    setRoutines(current => [routine, ...current.filter(r => r.id !== routine.id)]); setDraft([]); setMessage('Workout saved. You’re ready to move!'); return true;
  };
  const removeRoutine = async (id: string) => {
    const result = await supabase.from('workout_routines').delete().eq('id', id).eq('user_id', userId);
    if (result.error) { setMessage('Could not delete the routine. Please try again.'); return; }
    setRoutines(current => current.filter(r => r.id !== id)); setMessage('Routine deleted.');
  };
  return <WorkoutContext.Provider value={{ favourites, routines, draft, setDraft, draftName, setDraftName, add, toggleFavourite, save, removeRoutine, ready, units, unitsBusy, changeUnits, themeMode, themeBusy, changeTheme, notice: setMessage, account, identityChanged, saveDisplayName }}>
    {failure && <Alert severity="warning">{failure}</Alert>}{children}
    <Snackbar open={Boolean(message)} autoHideDuration={4500} onClose={() => setMessage('')} message={message} />
  </WorkoutContext.Provider>;
}
export function useWorkout() { const context = useContext(WorkoutContext); if (!context) throw new Error('WorkoutProvider is required'); return context; }
