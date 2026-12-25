// Copies of favourites and workout history kept in the browser's localStorage,
// so they are on screen straight after a page reload and when the network is unavailable.
// Lovable Cloud stays the main save; these copies are refreshed every time it answers.
export const FAVOURITES_KEY = 'fittrack.favourites';
export const HISTORY_KEY = 'fittrack.history';

/** Reads a saved list; returns an empty list when nothing is saved or the saved text is damaged. */
export function readLocalList<T>(key: string): T[] {
  if (typeof window === 'undefined') return [];
  try {
    const saved: unknown = JSON.parse(window.localStorage.getItem(key) ?? '[]');
    return Array.isArray(saved) ? (saved as T[]) : [];
  } catch { return []; }
}

/** Saves a list; a full or blocked localStorage is ignored because the Cloud save still holds the data. */
export function writeLocalList<T>(key: string, items: T[]) {
  if (typeof window === 'undefined') return;
  try { window.localStorage.setItem(key, JSON.stringify(items)); } catch { /* storage full or blocked */ }
}

// ---- Changes made while offline ----
// A note edit or a removal made without a connection is applied to the localStorage copy of the
// history and kept in a waiting list. When the connection returns, each waiting change is sent to
// Lovable Cloud and only then taken off the list, so nothing is lost if the sync is interrupted.
export const PENDING_KEY = 'fittrack.pending';
export const LOCAL_CHANGE_EVENT = 'fittrack-local-change';
import type { Session } from '@/lib/progress';
export type PendingChange = { id: string; type: 'note'; notes: string } | { id: string; type: 'remove' } | { id: string; type: 'create'; session: Session; routineId: string; ownerId: string };

export function readPending() { return readLocalList<PendingChange>(PENDING_KEY); }
function writePending(changes: PendingChange[]) {
  // The queue is the durable save, not an optional cache. Never claim success if storage is blocked/full.
  window.localStorage.setItem(PENDING_KEY, JSON.stringify(changes));
  if (typeof window !== 'undefined') window.dispatchEvent(new Event(LOCAL_CHANGE_EVENT));
}
/** Adds a waiting change. Only the newest change per workout is kept, so a removal replaces an earlier note edit. */
export function queueChange(change: PendingChange) {
  writePending([...readPending().filter(c => c.id !== change.id || (c.type === 'create' && change.type !== 'create')), change]);
}
/** Takes a workout's waiting change off the list. With `only`, a newer change made in the meantime stays. */
export function dropChange(id: string, only?: PendingChange) {
  const changes = readPending();
  const rest = changes.filter(c => c.id !== id || (only !== undefined && JSON.stringify(c) !== JSON.stringify(only)));
  if (rest.length !== changes.length) writePending(rest);
}
/** Shows a history list as it will look once the waiting changes are synced. */
export function applyPending<T extends { id: string; notes: string }>(sessions: T[], changes: PendingChange[]): T[] {
  const merged = [...sessions];
  for (const change of changes) {
    // A full Session supplies all history fields; callers use Session or a subset of its fields.
    if (change.type === 'create' && !merged.some(s => s.id === change.id)) merged.unshift(change.session as unknown as T);
  }
  return merged.flatMap(session => {
    const change = changes.find(c => c.id === session.id && c.type !== 'create');
    if (!change) return [session];
    return change.type === 'remove' ? [] : change.type === 'note' ? [{ ...session, notes: change.notes }] : [session];
  });
}
/** Applies a change to the localStorage history copy and puts it on the waiting list. */
export function changeOffline(change: PendingChange) {
  queueChange(change);
  writeLocalList(HISTORY_KEY, applyPending(readLocalList<Session>(HISTORY_KEY), [change]));
  window.dispatchEvent(new Event(LOCAL_CHANGE_EVENT));
}

// ---- Whose copies these are ----
// The localStorage copies belong to one person. When someone else logs in or the person logs out,
// the copies are cleared so one person's favourites and history are never shown to another.
export const OWNER_KEY = 'fittrack.owner';
/** Records who the copies belong to. Returns true when they belonged to someone else and were cleared. */
export function claimLocalData(ownerId: string) {
  if (typeof window === 'undefined') return false;
  try {
    const previous = window.localStorage.getItem(OWNER_KEY);
    // Copies saved before accounts existed have no owner recorded: they belong to whoever is here now.
    const changed = previous === null ? !ownerId : previous !== ownerId;
    if (changed) {
      for (const key of [FAVOURITES_KEY, HISTORY_KEY, PENDING_KEY]) window.localStorage.removeItem(key);
      window.dispatchEvent(new Event(LOCAL_CHANGE_EVENT));
    }
    window.localStorage.setItem(OWNER_KEY, ownerId);
    return changed;
  } catch { return false; }
}
