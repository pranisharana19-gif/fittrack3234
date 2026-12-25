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
export type PendingChange = { id: string; type: 'note'; notes: string } | { id: string; type: 'remove' };

export function readPending() { return readLocalList<PendingChange>(PENDING_KEY); }
function writePending(changes: PendingChange[]) {
  writeLocalList(PENDING_KEY, changes);
  if (typeof window !== 'undefined') window.dispatchEvent(new Event(LOCAL_CHANGE_EVENT));
}
/** Adds a waiting change. Only the newest change per workout is kept, so a removal replaces an earlier note edit. */
export function queueChange(change: PendingChange) {
  writePending([...readPending().filter(c => c.id !== change.id), change]);
}
/** Takes a workout's waiting change off the list. With `only`, a newer change made in the meantime stays. */
export function dropChange(id: string, only?: PendingChange) {
  const changes = readPending();
  const rest = changes.filter(c => c.id !== id || (only !== undefined && JSON.stringify(c) !== JSON.stringify(only)));
  if (rest.length !== changes.length) writePending(rest);
}
/** Shows a history list as it will look once the waiting changes are synced. */
export function applyPending<T extends { id: string; notes: string }>(sessions: T[], changes: PendingChange[]): T[] {
  return sessions.flatMap(session => {
    const change = changes.find(c => c.id === session.id);
    if (!change) return [session];
    return change.type === 'remove' ? [] : [{ ...session, notes: change.notes }];
  });
}
/** Applies a change to the localStorage history copy and puts it on the waiting list. */
export function changeOffline(change: PendingChange) {
  writeLocalList(HISTORY_KEY, applyPending(readLocalList<{ id: string; notes: string }>(HISTORY_KEY), [change]));
  queueChange(change);
}
