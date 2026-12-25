// Account rules shared by the log in, sign up and reset screens.
// Accounts are optional: a visitor without one is a guest whose saves belong to this browser.
import { readPending } from '@/lib/local-store';
import { syncPendingChanges } from '@/lib/progress';

export type Account = { email: string; name: string };
export type AuthMode = 'login' | 'signup' | 'forgot';
export const MIN_PASSWORD_LENGTH = 8;
export const MAX_NAME_LENGTH = 50;
export const WAITING_MESSAGE = 'Some workout changes are still waiting to sync. Reconnect and let them finish first, so they are not lost.';

/** A guest (or nobody) has no account; anyone else is known by their email. */
export function memberEmail(user: { email?: string | undefined; is_anonymous?: boolean | undefined } | null | undefined) {
  return !user || user.is_anonymous ? null : user.email ?? 'Your account';
}
export function validateDisplayName(name: string) {
  const trimmed = name.trim();
  if (!trimmed) return 'Enter a display name.';
  return trimmed.length > MAX_NAME_LENGTH ? `Keep your display name to ${MAX_NAME_LENGTH} characters or fewer.` : null;
}
export function validatePassword(password: string) {
  return password.length < MIN_PASSWORD_LENGTH ? `Use at least ${MIN_PASSWORD_LENGTH} characters for your password.` : null;
}
/** Returns the first problem with what was typed, or null when the form can be sent. */
export function validateCredentials(mode: AuthMode, values: { email: string; password: string; name: string }) {
  if (mode === 'signup') { const invalidName = validateDisplayName(values.name); if (invalidName) return invalidName; }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(values.email.trim())) return 'Enter a valid email address.';
  if (mode === 'forgot') return null;
  if (mode === 'login') return values.password ? null : 'Enter your password.';
  return validatePassword(values.password);
}
/** Turns a sign-in failure into a sentence a student can act on. */
export function authErrorMessage(error: unknown) {
  const e = error as { message?: string; code?: string; status?: number } | null;
  const text = `${e?.code ?? ''} ${e?.message ?? ''}`.toLowerCase();
  if (text.includes('invalid login') || text.includes('invalid_credentials')) return 'That email and password do not match an account.';
  if (text.includes('not confirmed')) return 'Confirm your email first: open the link we sent you, then log in.';
  if (text.includes('already') || text.includes('email_exists')) return 'That email already has an account. Log in instead.';
  if (text.includes('rate limit') || e?.status === 429) return 'Too many emails were requested. Wait a few minutes and try again.';
  if (text.includes('not allowed') || text.includes('email_address_invalid')) return 'That email address cannot receive email. Check it for typos.';
  if (text.includes('different from the old') || text.includes('same_password')) return 'Choose a password you have not used on this account.';
  if (text.includes('weak') || text.includes('at least')) return `Choose a stronger password of at least ${MIN_PASSWORD_LENGTH} characters.`;
  if (text.includes('fetch') || text.includes('network')) return 'You appear to be offline. Reconnect and try again.';
  return 'Something went wrong. Please try again.';
}
/** Workout changes saved only on this device belong to the current person, so they must sync before another signs in. */
export function hasWaitingChanges() { return readPending().length > 0; }
export async function readyToSwitchAccount() {
  if (hasWaitingChanges() && navigator.onLine) await syncPendingChanges();
  return !hasWaitingChanges();
}
