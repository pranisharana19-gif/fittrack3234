import { GatewayError, PaymentRequiredError, RateLimitError, streamResponse } from '@lovable.dev/ai-gateway';
import { API_URL, fetchExercises, type Exercise } from './exercises';
import { aiRoutine, BODYWEIGHT, buildSuggestion, pickCandidates, type CoachInput, type CoachResult } from './coach';

const INSTRUCTIONS = `You are a careful strength and fitness coach who builds one workout routine.
Choose 4 to 8 exercises ONLY from the numbered list of real exercises you are given, and refer to each by its id. Never invent an exercise or an id.
Fit the routine to the person's goal, level, focus and available time. Balance the muscle groups inside the chosen focus and avoid near-duplicates.
Pick sets (2-5) and repetitions (5-20) that suit the level and goal. Beginners get fewer sets and simpler movements.
Give each exercise a one-sentence reason in plain, friendly English. Give the routine a short name (at most 40 characters) and a one or two sentence summary.
Do not give medical advice.`;

const text = { type: 'string' } as const;
const whole = { type: 'integer' } as const;
const SCHEMA = {
  type: 'object', additionalProperties: false, required: ['name', 'summary', 'exercises'],
  properties: {
    name: text, summary: text,
    exercises: { type: 'array', items: { type: 'object', additionalProperties: false, required: ['id', 'sets', 'reps', 'why'], properties: { id: whole, sets: whole, reps: whole, why: text } } },
  },
};

/** Loads real exercises from wger for the chosen equipment (bodyweight is always included). */
async function loadExercises(equipmentIds: number[]): Promise<Exercise[]> {
  const pages = await Promise.all([BODYWEIGHT.id, ...equipmentIds].map(id => fetchExercises(`${API_URL}&equipment=${id}`)));
  return pages.flatMap(page => page.exercises);
}

export async function suggestRoutine(input: CoachInput): Promise<CoachResult> {
  const candidates = pickCandidates(await loadExercises(input.equipment), input);
  if (candidates.length < 4) return { ok: false, error: 'Too few real exercises match those choices right now. Add more equipment, pick another focus, or try again in a moment.' };
  const list = candidates.map(e => `${e.id} | ${e.name} | ${e.group} | ${e.muscles.join(', ') || '-'} | ${e.equipment.join(', ') || 'bodyweight'}`).join('\n');
  try {
    const stream = await streamResponse({
      model: 'openai/gpt-6.1-sol',
      instructions: INSTRUCTIONS,
      input: [{ role: 'user', content: `Goal: ${input.goal}\nLevel: ${input.level}\nFocus: ${input.focus}\nTime available: ${input.minutes} minutes\n\nREAL EXERCISES (id | name | group | muscles | equipment):\n${list}` }],
      text: { format: { type: 'json_schema', name: 'routine_suggestion', schema: SCHEMA, strict: true } },
    });
    let output = ''; let completed = false; let refused = false;
    for await (const event of stream) {
      if (event.type === 'response.output_text.delta') output += event.delta;
      else if (event.type === 'response.refusal.done') refused = true;
      else if (event.type === 'response.completed') completed = true;
    }
    if (refused) return { ok: false, error: 'The AI declined to suggest a routine for these choices.' };
    if (!completed) return { ok: false, error: 'The suggestion was cut off before it finished. Please try again.' };
    const parsed = aiRoutine.safeParse(JSON.parse(output));
    const suggestion = parsed.success ? buildSuggestion(parsed.data, candidates) : null;
    if (!suggestion) { console.error('[coach] suggestion had no usable exercises'); return { ok: false, error: 'The AI did not return a usable routine. Please try again.' }; }
    return { ok: true, suggestion };
  } catch (error) {
    if (error instanceof GatewayError) {
      console.error('[coach] gateway error', JSON.stringify(error.toJSON()));
      if (error.remote?.code === 'content_filter') return { ok: false, error: 'This suggestion was blocked by the AI content filter.' };
      if (error instanceof PaymentRequiredError) return { ok: false, error: 'AI suggestions are paused because this app has run out of AI credits.' };
      if (error instanceof RateLimitError) return { ok: false, error: 'The AI is busy right now. Wait a minute, then try again.' };
      return { ok: false, error: 'The suggestion could not be created. Please try again.' };
    }
    console.error('[coach] failed', error);
    return { ok: false, error: 'The suggestion could not be read. Please try again.' };
  }
}
