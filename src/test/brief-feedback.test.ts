import { beforeEach, describe, expect, it, vi } from 'vitest';
import { briefFeedback, EXAMPLE_BRIEF, EXAMPLE_REQUEST, COMPATIBLE_REQUEST } from '@/lib/brief-check';
import { runBriefCheck } from '@/lib/brief-check.server';

const { streamResponse } = vi.hoisted(() => ({ streamResponse: vi.fn() }));
vi.mock('@lovable.dev/ai-gateway', async (original) => ({ ...await original<object>(), streamResponse }));
const feedback = {
  verdict: 'conflicts', summary: 'A native-only app does not meet the browser requirement.',
  requirements: [{ requirement: 'Browser-based website', explanation: 'Your marker must be able to open it in Chrome.' }],
  conflicts: [{ severity: 'blocking', requirement: 'Browser-based website', request: 'Native-only iPhone and Android app', explanation: 'A native-only app cannot be graded as the requested website.', suggestion: 'Build an installable browser website instead.' }],
  matches: ['A fitness tracker is requested.'],
};
function respond(data: unknown, complete = true) {
  streamResponse.mockResolvedValue((async function* () {
    const text = JSON.stringify(data);
    yield { type: 'response.output_text.delta', delta: text.slice(0, 30) };
    yield { type: 'response.output_text.delta', delta: text.slice(30) };
    if (complete) yield { type: 'response.completed' };
  })());
}
beforeEach(() => vi.clearAllMocks());
describe('Assignment feedback contract', () => {
  it('requests explanations and platform conflicts from the supplied texts', async () => {
    respond(feedback);
    const result = await runBriefCheck({ brief: EXAMPLE_BRIEF, request: EXAMPLE_REQUEST });
    expect(result).toEqual({ ok: true, feedback });
    expect(streamResponse).toHaveBeenCalledWith(expect.objectContaining({
      instructions: expect.stringContaining('First extract each distinct requirement'),
      input: [{ role: 'user', content: expect.stringContaining(EXAMPLE_REQUEST) }],
      text: { format: expect.objectContaining({ schema: expect.objectContaining({ required: expect.arrayContaining(['requirements', 'conflicts']) }) }) },
    }));
  });
  it('keeps explanations and an empty conflict list for a compatible request', async () => {
    const compatible = { ...feedback, verdict: 'compatible', summary: 'This request fits the brief.', conflicts: [] };
    respond(compatible);
    expect(await runBriefCheck({ brief: EXAMPLE_BRIEF, request: COMPATIBLE_REQUEST })).toEqual({ ok: true, feedback: compatible });
  });
  it('rejects feedback without requirement explanations', () => {
    expect(briefFeedback.safeParse({ ...feedback, requirements: [] }).success).toBe(false);
    expect(briefFeedback.safeParse({ ...feedback, requirements: [{ requirement: 'Web', explanation: '' }] }).success).toBe(false);
  });
  it('never accepts an incomplete AI response as finished feedback', async () => {
    respond(feedback, false);
    expect(await runBriefCheck({ brief: EXAMPLE_BRIEF, request: EXAMPLE_REQUEST })).toEqual({ ok: false, error: 'The AI feedback was cut off before it finished. Please try again.' });
  });
});
