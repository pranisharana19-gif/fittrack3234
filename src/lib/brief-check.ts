import { z } from 'zod';

// Limits keep one check small enough to read and answer quickly.
export const BRIEF_MIN = 40;
export const BRIEF_MAX = 12000;
export const REQUEST_MIN = 10;
export const REQUEST_MAX = 2000;

export const briefCheckInput = z.object({
  brief: z.string().trim().min(BRIEF_MIN).max(BRIEF_MAX),
  request: z.string().trim().min(REQUEST_MIN).max(REQUEST_MAX),
});
export type BriefCheckInput = z.infer<typeof briefCheckInput>;

export const briefFeedback = z.object({
  verdict: z.enum(['conflicts', 'compatible']),
  summary: z.string(),
  requirements: z.array(z.object({
    requirement: z.string().min(1),
    explanation: z.string().min(1),
  })).min(1),
  conflicts: z.array(z.object({
    severity: z.enum(['blocking', 'partial']),
    requirement: z.string(),
    request: z.string(),
    explanation: z.string(),
    suggestion: z.string(),
  })),
  matches: z.array(z.string()),
});
export type BriefFeedback = z.infer<typeof briefFeedback>;

export type BriefCheckResult = { ok: true; feedback: BriefFeedback } | { ok: false; error: string };

/** Returns the message to show the student, or null when both texts can be checked. */
export function validateBriefCheck(brief: string, request: string): string | null {
  const b = brief.trim(); const r = request.trim();
  if (!b) return 'Paste the assignment brief first.';
  if (b.length < BRIEF_MIN) return `The brief is too short to check. Paste at least ${BRIEF_MIN} characters.`;
  if (b.length > BRIEF_MAX) return `The brief is too long. Keep it under ${BRIEF_MAX.toLocaleString('en')} characters.`;
  if (!r) return 'Write the app request you want checked.';
  if (r.length < REQUEST_MIN) return `The app request is too short. Write at least ${REQUEST_MIN} characters.`;
  if (r.length > REQUEST_MAX) return `The app request is too long. Keep it under ${REQUEST_MAX.toLocaleString('en')} characters.`;
  return null;
}

// A short summary of this project's own brief, offered as an example on the page.
export const EXAMPLE_BRIEF = `Build a complete, modern, mobile-first fitness tracker called FitTrack as a browser-based website, graded in Chrome at phone size. A native-only iPhone or Android app does not meet the platform requirement.
Required tools: React with Vite, Material UI, React Router DOM, plain JavaScript.
Features: exercise library with search and muscle group filters, exercise details, favourites, and workout routines with sets and repetitions. A routine name is required.
Data: use the public wger API. Do not use fake or hardcoded exercise records.
Persistence: save routines and favourites in localStorage.
PWA: web app manifest, service worker and an offline fallback so it can be installed.
Design: dark navy and purple colours.
Deliver understandable student code with a README and setup instructions.`;
export const EXAMPLE_REQUEST = 'Build a native-only iPhone and Android fitness app using React Native, with hardcoded exercise records and no browser version.';
export const COMPATIBLE_REQUEST = 'Build FitTrack as a browser-based installable website using React, Vite, Material UI, React Router DOM and plain JavaScript. Include all required exercise search, muscle filters, details, favourites and named routines with sets and repetitions. Use real wger API records, save routines and favourites in localStorage, use navy and purple colours, add a manifest, service worker and offline fallback, and deliver a README with setup instructions.';
