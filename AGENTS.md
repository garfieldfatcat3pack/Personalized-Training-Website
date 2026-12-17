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
  which are enabled; `add_connector` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

- The imported journal runs at /log using its existing hash navigation and browser-storage key; keep its data and training behavior unchanged to preserve saved records.
- Journal event listeners are aborted on unmount so navigating between the landing page and log never leaves stale handlers.
- The landing page reads storage only to detect a returning browser; it never creates or alters training records.
- Render the operator/contact footer once in the root shell; this keeps disclosures consistent across all content pages.
- Catastrophic HTML recovery stays dependency-free and mirrors the shell's skip/main/navigation/footer and palette locally; it must still work when app imports fail.
- Render unresolved email disclosures through ContactEmail, with a matching literal in dependency-free recovery; examples must never become mail destinations.
- Keep a single full journal illustration on the homepage; this prevents duplicate cropped previews from peeking between sections.
- Keep the homepage introduction content-height and its plan summary in normal document flow; this avoids empty scroll runway and overlapping content while retaining feature reveals.
- Gate journal initialization and every save on a versioned local notice acceptance; this prevents pre-acceptance writes and preserves existing records on mere page opens.
- Keep backup validation and storage operations in the browser-only journal-data module; this prevents uploads and imports from transferring another user's acceptance.
- Abort/reload mounted journal state when another tab changes journal data or acceptance; this prevents stale tabs from restoring deleted or imported records.
- Never serialize user input or thrown values to analytics or editor diagnostics; fixed error messages prevent accidental health-data disclosure.
- Server error interception retains only an occurrence timestamp and emits a fixed notice for every console.error argument; this protects against framework serialization of sensitive thrown values.
- Use the shared policy shell's opt-in draft/date/contents options for legal pages; this keeps dates, draft comments and contents consistent.
- Change TERMS_VERSION when Terms materially change, without renaming storage keys; this requires renewed local acceptance while preserving saved training records.
- Keep numeric legal-draft limits in terms-rules with concrete tests; this prevents the displayed limits from drifting from the owner's instructions.
- Render the first skip link and footer in the document shell, with skip activation calling focus-main without changing the hash; this preserves journal views and covers recovery pages.
- Use PageHeader for policy, notice, data and recovery pages; this supplies consistent header/navigation landmarks without changing journal content.
- Keep native browser dialog/date/file controls and test their keyboard focus, Escape and restoration; this avoids replacing established browser accessibility with custom focus traps.
- Goal plans use optional program metadata within the existing journal key and schema; legacy metadata-free journals remain unchanged and new plans never overwrite any existing journal.
- Generate goal presets with browser-safe pure functions and keep quiz answers out of URLs, requests and diagnostics; this keeps sensitive choices local and testable.
- Derive goal-plan calendars, block counts and backup validation from program metadata while retaining the imported demo path; this supports variable durations without changing legacy records.

- Mount the React Record picker only in the journal's Record view and unmount it on navigation; this isolates future camera work from legacy workout handlers and reuses the shared Button.
- Recorder preferences use stable exercise IDs and a separate versioned browser key, reading legacy custom names without rewriting them; renaming/hiding never alters historical workouts or backup format.
- Recorder vision stays unloaded until explicitly started in later steps: on-device MediaPipe body landmarks feed movement counters, while plate tracking is separate; this prevents idle camera access and conflating body joints with bar path.
- Keep pinned MediaPipe loader and hosted-binary pointer in public/wasm; load URLs only after browser tracking mounts, never import WASM into the server bundle.
- Homepage movement previews use an isolated native dialog with clearly labelled illustrative assets, never recorder initialization; this avoids camera access, journal writes and misleading analysis claims.
- Record camera requests video-only getUserMedia only on Enable camera, keeps clips as in-tab object URLs (revoked on discard/leave) and never stores or uploads footage; this keeps training video on device.
- Homepage walkthrough sample data lives in lib/sample-report with pure comparison helpers and is labelled "Interactive example"; it never reads or writes journal storage, so sample values stay out of workout history.
- Keep push-up phase counting in a pure joint/timestamp module; active-set pose feeds and in-tab corrections never write history.

- Equipment tracking uses pure helpers separate from pose; process frames only in tap mode and retain segmented replay in tab memory, avoiding uploads.
