import { describe, expect, it } from 'vitest';
import { BRIEF_MAX, REQUEST_MAX, EXAMPLE_BRIEF, EXAMPLE_REQUEST, COMPATIBLE_REQUEST, briefCheckInput, validateBriefCheck } from '@/lib/brief-check';
describe('Brief checker input rules', () => {
  it('requires the assignment brief', () => { expect(validateBriefCheck('   ', EXAMPLE_REQUEST)).toBe('Paste the assignment brief first.'); });
  it('requires the app request', () => { expect(validateBriefCheck(EXAMPLE_BRIEF, '  ')).toBe('Write the app request you want checked.'); });
  it('rejects texts that are too short or too long', () => {
    expect(validateBriefCheck('Too short', EXAMPLE_REQUEST)).toMatch(/too short/);
    expect(validateBriefCheck('a'.repeat(BRIEF_MAX + 1), EXAMPLE_REQUEST)).toMatch(/too long/);
    expect(validateBriefCheck(EXAMPLE_BRIEF, 'An app')).toMatch(/too short/);
    expect(validateBriefCheck(EXAMPLE_BRIEF, 'a'.repeat(REQUEST_MAX + 1))).toMatch(/too long/);
  });
  it('accepts the example and the server applies the same limits', () => {
    expect(validateBriefCheck(EXAMPLE_BRIEF, EXAMPLE_REQUEST)).toBeNull();
    expect(briefCheckInput.safeParse({ brief: EXAMPLE_BRIEF, request: EXAMPLE_REQUEST }).success).toBe(true);
    expect(briefCheckInput.safeParse({ brief: 'a'.repeat(BRIEF_MAX + 1), request: EXAMPLE_REQUEST }).success).toBe(false);
    expect(briefCheckInput.safeParse({ brief: EXAMPLE_BRIEF, request: '' }).success).toBe(false);
  });
  it('accepts the compatible sample with the same server and form rules', () => {
    expect(validateBriefCheck(EXAMPLE_BRIEF, COMPATIBLE_REQUEST)).toBeNull();
    expect(briefCheckInput.safeParse({ brief: EXAMPLE_BRIEF, request: COMPATIBLE_REQUEST }).success).toBe(true);
  });
});
