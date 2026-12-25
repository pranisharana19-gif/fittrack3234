import { beforeEach, describe, expect, it, vi } from 'vitest';
import { finishSession, syncPendingChanges, type Session } from '@/lib/progress';
import { applyPending, changeOffline, HISTORY_KEY, readLocalList, readPending } from '@/lib/local-store';
const cloud = vi.hoisted(() => ({ owner: 'visitor', down: false, loseResponse: false, rows: new Map<string, Record<string, unknown>>(), calls: 0 }));
vi.mock('@/integrations/supabase/client', () => ({ supabase: {
  auth: { getSession: async () => ({ data: { session: { user: { id: cloud.owner } } } }) },
  from: () => ({
    upsert: async (row: Record<string, unknown>, options: unknown) => {
      expect(options).toEqual({ onConflict: 'id', ignoreDuplicates: true });
      cloud.calls++;
      if (cloud.down) return { error: new Error('Offline') };
      const id = String(row['id']); if (!cloud.rows.has(id)) cloud.rows.set(id, row);
      if (cloud.loseResponse) { cloud.loseResponse = false; return { error: new Error('Response lost') }; }
      return { error: null };
    },
    update: (values: { notes: string }) => ({ eq: (_: string, id: string) => ({ select: () => ({ single: async () => {
      const row = cloud.rows.get(id); if (!row) return { error: { code: 'PGRST116' } };
      row['notes'] = values.notes; return { error: null };
    } }) }) }),
    delete: () => ({ eq: async (_: string, id: string) => { cloud.rows.delete(id); return { error: null }; } }),
  }),
} }));
const exercises = [{ name: 'Press', group: 'Chest', sets: 2, reps: 10, weights: [20, null] }];
beforeEach(() => { localStorage.clear(); cloud.rows.clear(); cloud.owner = 'visitor'; cloud.down = false; cloud.loseResponse = false; cloud.calls = 0; vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(false); });
describe('Finishing workouts offline', () => {
  it('saves all workout fields locally and retains them when history is read again', async () => {
    const result = await finishSession('routine', 'Morning workout', exercises, '  Felt strong.  ');
    expect(result.queued).toBe(true); expect(cloud.calls).toBe(0);
    expect(readLocalList<Session>(HISTORY_KEY)).toEqual([result.session]);
    expect(result.session).toMatchObject({ routineName: 'Morning workout', exercises, totalSets: 2, notes: 'Felt strong.' });
    expect(Number.isNaN(Date.parse(result.session.completedAt))).toBe(false);
    expect(applyPending<Session>([], readPending())).toEqual([result.session]);
  });
  it('syncs the original completion time and stable ID only once after a lost response', async () => {
    const { session } = await finishSession('routine', 'Morning workout', exercises);
    cloud.loseResponse = true;
    expect(await syncPendingChanges()).toEqual({ synced: 0, waiting: 1 });
    expect(cloud.rows.size).toBe(1);
    expect(await syncPendingChanges()).toEqual({ synced: 1, waiting: 0 });
    expect(cloud.rows.size).toBe(1);
    expect(cloud.rows.get(session.id)).toMatchObject({ id: session.id, completed_at: session.completedAt, total_sets: 2, exercises });
  });
  it('keeps a failed creation and its later note edit until both can sync in order', async () => {
    const { session } = await finishSession('routine', 'Morning workout', exercises, 'First');
    changeOffline({ id: session.id, type: 'note', notes: 'Improve control' });
    expect(applyPending<Session>([], readPending())[0]?.notes).toBe('Improve control');
    cloud.down = true; expect(await syncPendingChanges()).toEqual({ synced: 0, waiting: 2 });
    cloud.down = false; expect(await syncPendingChanges()).toEqual({ synced: 2, waiting: 0 });
    expect(cloud.rows.get(session.id)?.['notes']).toBe('Improve control');
  });
  it('keeps a removal after creation, so even an uncertain upload cannot resurrect it', async () => {
    const { session } = await finishSession('routine', 'Morning workout', exercises);
    cloud.loseResponse = true; await syncPendingChanges();
    changeOffline({ id: session.id, type: 'remove' });
    expect(applyPending<Session>([], readPending())).toEqual([]);
    expect(await syncPendingChanges()).toEqual({ synced: 2, waiting: 0 });
    expect(cloud.rows.size).toBe(0);
  });
  it('never uploads a workout or its edits into a different visitor space', async () => {
    const { session } = await finishSession('routine', 'Morning workout', exercises);
    changeOffline({ id: session.id, type: 'note', notes: 'Private' });
    cloud.owner = 'other'; expect(await syncPendingChanges()).toEqual({ synced: 0, waiting: 2 });
    expect(cloud.calls).toBe(0);
  });
  it('does not report a saved workout when localStorage is blocked', async () => {
    const storage = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => { throw new Error('Full'); });
    await expect(finishSession('routine', 'Morning workout', exercises)).rejects.toThrow('Full');
    storage.mockRestore(); expect(cloud.calls).toBe(0); expect(readPending()).toEqual([]);
  });
  it('rejects no completed sets and excessive notes before saving anything', async () => {
    await expect(finishSession('routine', 'Morning workout', [])).rejects.toThrow('Complete at least one set');
    await expect(finishSession('routine', 'Morning workout', exercises, 'a'.repeat(1001))).rejects.toThrow('1000');
    expect(readPending()).toEqual([]);
  });
  it('notifies history readers after an offline note is saved in the local copy', async () => {
    const { session } = await finishSession('routine', 'Morning workout', exercises);
    const seen: string[] = [];
    const listener = () => { seen.push(readLocalList<Session>(HISTORY_KEY)[0]?.notes ?? ''); };
    window.addEventListener('fittrack-local-change', listener);
    changeOffline({ id: session.id, type: 'note', notes: 'More rest' });
    window.removeEventListener('fittrack-local-change', listener);
    expect(seen.at(-1)).toBe('More rest');
  });
  it('retains a safe retry when storage becomes blocked during acknowledgement', async () => {
    await finishSession('routine', 'Morning workout', exercises);
    const storage = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => { throw new Error('Full'); });
    expect(await syncPendingChanges()).toEqual({ synced: 0, waiting: 1 });
    storage.mockRestore();
    expect(await syncPendingChanges()).toEqual({ synced: 1, waiting: 0 });
    expect(cloud.rows.size).toBe(1);
  });
  it('finishes normally online using the same durable ID and clears the waiting save', async () => {
    vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(true);
    const result = await finishSession('routine', 'Morning workout', exercises, 'Strong');
    expect(result.queued).toBe(false);
    expect(cloud.rows.get(result.session.id)?.['notes']).toBe('Strong');
    expect(readPending()).toEqual([]);
  });
  it('still finishes locally when the browser says online but the upload fails', async () => {
    vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(true); cloud.down = true;
    const result = await finishSession('routine', 'Morning workout', exercises);
    expect(result.queued).toBe(true);
    expect(readLocalList<Session>(HISTORY_KEY)).toEqual([result.session]);
    expect(readPending()).toHaveLength(1);
  });
});
