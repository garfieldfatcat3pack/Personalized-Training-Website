# Record your workout tab

## What exists today (checked in the project)

- **Journal page** `/log` — `src/routes/log.tsx` renders the shell; `src/lib/training-journal.ts` draws everything inside it.
- **Navigation, desktop and mobile** — one left rail in `log.tsx` (`<header class="rail">` with Home, Your data, Build a plan) plus three journal tabs written by `render()` in `training-journal.ts` (line ~257: Today, Program, History, using `#today`, `#program/N`, `#history`). On phones the same rail turns into a top bar through the `@media (max-width: 830px)` and `600px` rules in `src/styles.css`. There is no separate mobile menu.
- **Other pages** use `src/components/page-header.tsx`, `site-footer.tsx` (shared footer, rendered once in `src/routes/__root.tsx`) and `policy-page.tsx`.
- **Exercise IDs** — there are none that stay the same everywhere. Exercises are named by text: `library` in `training-journal.ts` (Front squat, Back squat, Hang power clean…) and the goal presets in `src/lib/goal-plan.ts` (Bench press, Deadlift, Back squat…). Inside a session each movement gets a position ID (`p0`, `p1`…), which differs between sessions.
- **Workout log** — browser storage key `training-program-demo-browser-v1`, checked by `journalSchema` in `src/lib/journal-data.ts`. Each session holds `plan` and `log`; each logged set is `{reps, load, done}` plus a movement `note`.
- **User preferences** — only the notice acceptance (`training-journal-notice-acceptance-v1`) and goal-plan details (`program`). No units, camera or display settings.
- **Sign-in boundaries** — none, by your rule: no accounts and no database. The only gate is the age/terms notice (`JournalNotice`, `hasCurrentAcceptance`). No tables to reuse.
- **Shared design parts** — the CSS classes in `src/styles.css` (`.button`, `.rail`, `.section-head`, `.stack`, `.toast`), the native `<dialog id="dialog">`, and the `#notice` status message. `src/components/ui` is empty.

## Missing, with the smallest fitting addition

- **Stable exercise IDs** → a small exercise list file (`src/lib/exercise-catalog.ts`) mapping today's names to fixed IDs such as `back-squat`, with a "supports bar path" flag (squat, bench, deadlift, clean). Existing records stay as they are and are matched by name.
- **Custom exercises** → a new separate browser key (`training-journal-custom-exercises-v1`), so the journal format and backup check stay unchanged until a later step adds them.
- **Camera, stick figure and rep counting** → run on the device in the browser with a self-hosted pose model (for example MediaPipe Pose Landmarker files served from the site). Video is never uploaded or saved by default. This fits the "data stays in the browser" rule but still needs your answer to the open owner item about where video is processed, plus updated privacy pages.
- **Saving a recorded set** → write reps (and load typed by the user) into the existing set fields of a chosen session. Rep count and bar path are shown as estimates; only numbers are saved, never video.

## Roadmap in build order

1. **Record tab and exercise picker (first build, only this).** Add a fourth journal tab "Record" (`#record`) next to Today, Program and History, with an exercise picker: search the catalog, pick one, or type a custom name. Shows the chosen exercise and a disabled "Start camera — coming next" note. Saves nothing to the workout log.
2. Camera preview and permission messages, with no recording stored.
3. Stick figure overlay and rep counter (estimate, training aid only).
4. Bar path view for supported lifts.
5. Save the set into a chosen session's history; add custom exercises to backups.
6. Privacy, health-data and accessibility page updates; coach/lawyer review.

## Screens to check after the first build

Today, Program (a week and a session), History, the new Record tab, Build a plan (`/plan`), Your data (backup and restore), the first-visit notice, and the homepage. Each at 375px and 1280px, keyboard only, plus a check that saved workouts load unchanged.

## How to restore the previous version

The current working version is saved as "Add private goal picker with matching training plans…". If anything breaks, open the chat history above, find that earlier message and click **Restore** (or use the version history). Saved training in the browser is not affected, because the first build does not change its format.

## Technical details

- Tab added in `render()`'s tab list and `route()` switch in `training-journal.ts`; new view function `recordView()`; listeners added under the existing abort signal.
- `exercise-catalog.ts`: pure functions `findExercise(name)`, `searchExercises(query)`, tested in `src/test/`.
- Custom exercise names validated (1–80 characters, same as `movement.name`); stored only after notice acceptance.
- No changes to `JOURNAL_KEY`, `journalSchema`, `TERMS_VERSION` or backups in step 1.
