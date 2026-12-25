import { beforeEach, describe, expect, it, vi } from 'vitest';
import { applyPending, changeOffline, HISTORY_KEY, queueChange, readLocalList, readPending, writeLocalList } from '@/lib/local-store';
import { syncPendingChanges } from '@/lib/progress';

const cloud = vi.hoisted(() => ({ down: false, missing: false, notes: {} as Record<string, string>, removed: [] as string[] }));
vi.mock('@/integrations/supabase/client', () => ({ supabase: { from: () => ({
  update: (values: { notes: string }) => ({ eq: (_column: string, id: string) => ({ select: () => ({ single: async () => {
    if (cloud.down) return { error: new Error('Failed to fetch') };
    if (cloud.missing) return { error: { code: 'PGRST116' } };
    cloud.notes[id] = values.notes; return { data: { id }, error: null };
  } }) }) }),
  delete: () => ({ eq: async (_column: string, id: string) => {
    if (cloud.down) return { error: new Error('Failed to fetch') };
    cloud.removed.push(id); return { error: null };
  } }),
}) } }));

const history = [{ id: 'a', notes: 'Old note' }, { id: 'b', notes: '' }, { id: 'c', notes: '' }];
beforeEach(() => { window.localStorage.clear(); cloud.down = false; cloud.missing = false; cloud.notes = {}; cloud.removed = []; });

describe('Offline workout history changes', () => {
  it('applies note edits and removals to the localStorage history straight away', () => {
    writeLocalList(HISTORY_KEY, history);
    changeOffline({ id: 'a', type: 'note', notes: 'New note' });
    changeOffline({ id: 'b', type: 'remove' });
    expect(readLocalList(HISTORY_KEY)).toEqual([{ id: 'a', notes: 'New note' }, { id: 'c', notes: '' }]);
    expect(readPending()).toHaveLength(2);
  });
  it('keeps only the newest waiting change for each workout', () => {
    queueChange({ id: 'a', type: 'note', notes: 'First' });
    queueChange({ id: 'a', type: 'note', notes: 'Second' });
    expect(readPending()).toEqual([{ id: 'a', type: 'note', notes: 'Second' }]);
    queueChange({ id: 'a', type: 'remove' });
    expect(readPending()).toEqual([{ id: 'a', type: 'remove' }]);
  });
  it('lays waiting changes over freshly loaded history so they are not undone', () => {
    expect(applyPending(history, [{ id: 'a', type: 'note', notes: 'New note' }, { id: 'c', type: 'remove' }])).toEqual([{ id: 'a', notes: 'New note' }, { id: 'b', notes: '' }]);
  });
  it('keeps every change waiting while the connection is still down', async () => {
    queueChange({ id: 'a', type: 'note', notes: 'New note' }); queueChange({ id: 'b', type: 'remove' });
    cloud.down = true;
    expect(await syncPendingChanges()).toEqual({ synced: 0, waiting: 2 });
    expect(readPending()).toHaveLength(2);
  });
  it('sends waiting changes once online and clears them only after they are accepted', async () => {
    queueChange({ id: 'a', type: 'note', notes: 'New note' }); queueChange({ id: 'b', type: 'remove' });
    expect(await syncPendingChanges()).toEqual({ synced: 2, waiting: 0 });
    expect(cloud.notes).toEqual({ a: 'New note' }); expect(cloud.removed).toEqual(['b']);
    expect(readPending()).toEqual([]);
  });
  it('drops a note edit for a workout that no longer exists instead of retrying forever', async () => {
    queueChange({ id: 'gone', type: 'note', notes: 'Too late' }); cloud.missing = true;
    expect(await syncPendingChanges()).toEqual({ synced: 1, waiting: 0 });
  });
});
