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
