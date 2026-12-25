# FitTrack

A mobile-first fitness tracker with a real wger exercise library, exercise details, favourites, and personal workout routines. The interface uses **Material UI**, React, and custom CSS in a dark navy and purple palette.

## Important assignment differences

This is the installable website option selected in the conversation, not a native iPhone/Android app. Lovable's fixed web stack uses **TanStack Start + TanStack Router** on **Vite**, so this project does **not** use React Router DOM. Source files use **TypeScript/TSX** rather than plain JavaScript. Favourites and workout history are saved in **localStorage** (`src/lib/local-store.ts`, keys `fittrack.favourites` and `fittrack.history`) so they survive a page reload, and are also kept in **Lovable Cloud**, which stays the main save for routines and everything else. New completed workouts, note edits and workout removals made without a connection are applied to the localStorage copy, queued under `fittrack.pending`, and uploaded by `syncPendingChanges` (`src/lib/progress.ts`) when the connection returns; a change leaves the queue only after the upload succeeds. New workouts keep their original completion time and a stable UUID; conflict-ignore insertion prevents duplicates after a lost response, and creations sync before their later edits or removals. New workouts upload only to the visitor space that created them. Blocked/full browser storage is reported instead of claiming an offline save. Retry runs on reconnect, window focus and every 30 seconds while connected. The router and TypeScript differences mean it does not satisfy those two exact technical requirements in the original college brief. Do not present it as exact compliance.

## Run locally

Use a current Node.js version compatible with Vite 8 (Node 22.12+ recommended), and npm:

```sh
npm install
npm run dev
```

Open the local address printed in the terminal. The sandbox preview uses port 8080. The committed `.env` contains public connection settings for this project's Lovable Cloud; it contains no private service credentials. Local development requires a connection to that project's Cloud for saves and to wger for exercise data.

```sh
npm test -- --maxWorkers=2
npm run build
npm run preview
```

Production deployment uses the configured Cloudflare target. Use Lovable Publish for the hosted website.

## Structure

```text
src/
  routes/
    __root.tsx               Shared Material UI theme, save provider and navigation
    index.tsx                Exercise search, muscle filters, API pages and cards
    exercise.$id.tsx         /exercise/:id details and instructions
    my-workout.tsx           /my-workout routine editor and saved routines
    favourites.tsx           Favourite exercise collection
  components/fittrack/
    Layout.tsx               Side navigation, phone navigation and install help
    ExerciseCard.tsx         Reusable exercise card
    WorkoutProvider.tsx      Anonymous private session, saves and current draft
    theme.ts                 Material UI theme
  lib/
    exercises.ts             wger fetch, normalization, queries and validation
    metadata.ts              Page titles and descriptions
    pwa.ts                   Guarded production-only offline registration
    units.ts                 kg/cm and lb/in conversion and formatting
  test/
    workout-rules.test.ts    Name, exercise, sets/reps and filter tests
    app-routing.test.tsx    Route matching test
  assets/                    CDN pointer for the fitness banner
  styles.css                 Semantic colours and mobile-first layout
public/
  manifest.webmanifest       App name, installation settings and icons
  favicon.svg
  icon-192.png
  icon-512.png
vite.config.ts               Vite and generated service worker configuration
```

## How it works

- A route loader obtains the first real wger API page using React Query. `fetchExercises` uses async/await and checks unsuccessful HTTP responses and the response shape. `useEffect` in the library runs async public API requests for retry and load-more. No hardcoded exercise records are used in the app; tests have isolated synthetic fixtures only.
- Search, muscle selection and sorting are URL state, so back/forward navigation retains them. Search covers currently loaded records; Load more retrieves additional wger pages. Some API exercises have no images; these use a clearly labelled illustrative training photo, not a demonstration of that exercise.
- `WorkoutProvider` holds the unsaved draft, favourite list and saved routines in React state. Adding an exercise gives it 3 sets and 12 repetitions, both editable. Duplicate exercises are not added. A nonblank routine name and at least one exercise are required; sets must be whole numbers 1–100 and repetitions 1–1000.
- A private anonymous Cloud session is created automatically, without collecting an email. Owner-only access rules protect saved routines and favourites. Refreshing the same browser retains the session and retrieves its saves. This is not cross-device syncing: another browser has another space. Clearing browser/session data loses access. Unsaved drafts do not survive refresh. Network save failures are reported rather than silently accepted.
- The Brief check page (`/brief-check`, `src/routes/brief-check.tsx`) stays outside the fitness menus. It offers an assignment sample with conflicting native-only/hardcoded-data and compatible browser-website requests. Choose a sample, then Check for conflicts to get plain-English requirement explanations, conflicts with practical suggestions, and matching points. The sample preserves the assignment's original tool requirements, not this app's actual stack. `src/lib/brief-check.functions.ts` requires the visitor's private session and validates text lengths before calling the Lovable AI Gateway. Texts are not saved. Feedback is AI-written and can be wrong; changing either text clears the previous result.
- The unit selector beside the theme control chooses kg/cm or lb/in for workout weights, personal bests and body measurements. The preference is saved in the visitor's private Cloud space. Stored values remain canonical kg/cm; the body tracker keeps precise conversion fields alongside its original columns for compatibility.
- Exercise information and images come from [wger](https://wger.de/en/software/api). Details display the record's license and author when present. The banner is AI-generated illustrative artwork.

## Installation and offline behaviour

The manifest provides FitTrack's name, colours, and icons. On a published website, Chrome may show an install prompt. On iPhone, use Safari → Share → Add to Home Screen. The Install FitTrack button explains both paths when a native browser prompt is unavailable.

`vite-plugin-pwa` generates `/sw.js` into `dist/client`. The wrapper is the **only** registrar and refuses development, Lovable preview, iframe and `?sw=off` contexts. Navigation uses NetworkFirst and same-origin hashed assets use CacheFirst. OAuth navigation is excluded. The worker caches visited pages after taking control, not every route in advance. An offline banner explains that new exercise requests and saving routines need a connection. An already opened workout can be finished offline; its sets, weights and note are kept in localStorage until sync. Reopening a saved routine from scratch offline is not supported because routines still load online. Offline behaviour must be checked on the **published** website, not inside the Lovable editor. It has not been verified on physical phones.
