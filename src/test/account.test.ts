import { beforeEach, describe, expect, it, vi } from 'vitest';

const sync = vi.hoisted(() => ({ calls: 0, clears: false }));
vi.mock('@/lib/progress', () => ({ syncPendingChanges: async () => { sync.calls += 1; if (sync.clears) window.localStorage.removeItem('fittrack.pending'); return { synced: 0, waiting: 0 }; } }));
import { authErrorMessage, memberEmail, readyToSwitchAccount, validateCredentials } from '@/lib/account';
import { claimLocalData, FAVOURITES_KEY, HISTORY_KEY, PENDING_KEY, readLocalList, writeLocalList } from '@/lib/local-store';

beforeEach(() => { window.localStorage.clear(); sync.calls = 0; sync.clears = false; });

describe('account rules', () => {
  it('treats a guest as having no account and a signed-up person as known by email', () => {
    expect(memberEmail({ is_anonymous: true })).toBeNull();
    expect(memberEmail(null)).toBeNull();
    expect(memberEmail({ email: 'pranisha@college.edu', is_anonymous: false })).toBe('pranisha@college.edu');
  });
  it('requires a display name, a valid email and an 8-character password to sign up', () => {
    const ok = { name: 'Pranisha', email: 'pranisha@college.edu', password: 'longenough' };
    expect(validateCredentials('signup', ok)).toBeNull();
    expect(validateCredentials('signup', { ...ok, name: '  ' })).toBe('Enter a display name.');
    expect(validateCredentials('signup', { ...ok, name: 'x'.repeat(51) })).toMatch(/50 characters/);
    expect(validateCredentials('signup', { ...ok, email: 'not-an-email' })).toBe('Enter a valid email address.');
    expect(validateCredentials('signup', { ...ok, password: '1234567' })).toMatch(/at least 8/);
  });
  it('needs only an email and password to log in, and only an email to reset', () => {
    expect(validateCredentials('login', { name: '', email: 'a@b.co', password: 'x' })).toBeNull();
    expect(validateCredentials('login', { name: '', email: 'a@b.co', password: '' })).toBe('Enter your password.');
    expect(validateCredentials('forgot', { name: '', email: 'a@b.co', password: '' })).toBeNull();
  });
  it('explains a wrong password and an unconfirmed email in plain words', () => {
    expect(authErrorMessage({ message: 'Invalid login credentials' })).toMatch(/do not match/);
    expect(authErrorMessage({ message: 'Email not confirmed' })).toMatch(/Confirm your email/);
  });
});

describe('localStorage copies belong to one person', () => {
  const fill = () => { writeLocalList(FAVOURITES_KEY, [{ id: 1 }]); writeLocalList(HISTORY_KEY, [{ id: 'w' }]); };
  it('adopts copies saved before accounts existed and keeps them for the same person', () => {
    fill();
    expect(claimLocalData('guest-1')).toBe(false);
    expect(claimLocalData('guest-1')).toBe(false);
    expect(readLocalList(FAVOURITES_KEY)).toHaveLength(1);
    expect(readLocalList(HISTORY_KEY)).toHaveLength(1);
  });
  it('clears the copies when a different person logs in or the person logs out', () => {
    fill(); claimLocalData('guest-1');
    expect(claimLocalData('member-2')).toBe(true);
    expect(readLocalList(FAVOURITES_KEY)).toHaveLength(0);
    fill();
    expect(claimLocalData('')).toBe(true);
    expect(readLocalList(HISTORY_KEY)).toHaveLength(0);
  });
});

describe('switching account with workout changes waiting', () => {
  const queue = () => window.localStorage.setItem(PENDING_KEY, JSON.stringify([{ id: 'w', type: 'remove' }]));
  it('allows the switch when nothing is waiting', async () => { expect(await readyToSwitchAccount()).toBe(true); expect(sync.calls).toBe(0); });
  it('refuses while a change is still waiting after a sync attempt', async () => { queue(); expect(await readyToSwitchAccount()).toBe(false); expect(sync.calls).toBe(1); });
  it('allows the switch once the waiting change has synced', async () => { queue(); sync.clears = true; expect(await readyToSwitchAccount()).toBe(true); });
});
