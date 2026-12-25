import { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Alert, Button, TextField } from '@mui/material';
import { MAX_NOTE_LENGTH, saveSessionNotes, validateWorkoutNote, type Session } from '@/lib/progress';
import { changeOffline, dropChange, readPending } from '@/lib/local-store';
import { useWorkout } from './WorkoutProvider';

/** `offline` saves the note on this device and leaves the upload to the sync that runs after reconnecting. */
export function SessionNotes({ session, offline = false }: { session: Session; offline?: boolean }) {
  const [editing, setEditing] = useState(false);
  const [text, setText] = useState(session.notes);
  const queryClient = useQueryClient();
  const { notice } = useWorkout();
  const invalid = validateWorkoutNote(text);
  const queued = offline || readPending().some(c => c.id === session.id && c.type === 'create');
  // networkMode 'always': React Query would otherwise pause this while the browser is offline.
  const save = useMutation({ networkMode: 'always', mutationFn: async () => {
    if (queued) { changeOffline({ id: session.id, type: 'note', notes: text.trim() }); return; }
    await saveSessionNotes(session.id, text); dropChange(session.id);
  }, onSuccess: async () => {
    if (!queued) await queryClient.invalidateQueries({ queryKey: ['progress', 'history'] });
    setEditing(false);
    notice(queued ? 'Note saved on this device. It will sync when you are back online.' : text.trim() ? 'Workout note saved.' : 'Workout note removed.');
  } });
  return <div className="history-notes">
    <h4>Session note</h4>
    {editing ? <><TextField fullWidth multiline minRows={3} label="Edit session note" value={text} disabled={save.isPending} onChange={event => setText(event.target.value)} error={Boolean(invalid)} helperText={invalid ?? `${text.trim().length} / ${MAX_NOTE_LENGTH} characters · Leave blank to remove your note.`} />
      {save.isError && <Alert severity="error">Your note could not be saved. Your text is still here — check your connection and try again.</Alert>}
      <div className="note-actions"><Button variant="contained" disabled={save.isPending || Boolean(invalid)} onClick={() => save.mutate()}>{save.isPending ? 'Saving note…' : 'Save note'}</Button><Button disabled={save.isPending} onClick={() => setEditing(false)}>Cancel</Button></div></>
      : <><p>{session.notes || 'No note for this session yet.'}</p><Button size="small" onClick={() => { setText(session.notes); save.reset(); setEditing(true); }}>{session.notes ? 'Edit note' : 'Add note'}</Button></>}
  </div>;
}