<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `get_connector_setup_url` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

## FitTrack architecture
- Keep TanStack Start file routes and TypeScript because this project's supported web stack fixes them; document deviations from the assignment.
- Use Material UI controls and custom semantic-token CSS for FitTrack; do not use the bundled shadcn controls for its interface.
- Fetch real wger exercise data with React Query route loaders and an explicit useEffect refresh/load-more path; never invent exercise records.
- Store personal data in Lovable Cloud with owner-scoped access. Accounts are optional: visitors start as anonymous sessions and sign-up upgrades that same session (so data keeps its owner); AccountSync holds the only auth listener, and localStorage copies are cleared when the owner changes. favourites and history also use src/lib/local-store.ts to meet the brief. Overlay queued workout creations, note edits and removals on Cloud history until syncPendingChanges acknowledges them. New workouts keep a stable UUID, completion time and owner; insert with conflict-ignore before later edits/removals so interrupted uploads never duplicate workouts. Queue writes must succeed before reporting a local save.
- Call AI only through @lovable.dev/ai-gateway in session-protected server functions (src/lib/*.functions.ts + *.server.ts), so the workspace key stays on the server and anonymous callers cannot spend it.
- Generate offline support with vite-plugin-pwa; one guarded registration wrapper excludes development, preview, and iframe contexts.
