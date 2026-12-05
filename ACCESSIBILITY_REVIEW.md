# Accessibility review — December 5, 2026

## Scope and findings

Target: WCAG 2.2 Level AA. No overlay, widget, account, cloud storage, training feature, or substantive policy change was added. Journal keys and Terms acceptance version are unchanged. Only accessibility-required presentation, focus, labels and error/status behavior changed.

### Critical / blocking issues

- The imported journal used `#main` for skipping; its hash router treated this as an unknown view and showed Today. The shared skip action now focuses main without changing the hash or saved records (`src/lib/focus-main.ts`, `src/routes/__root.tsx`).
- Workout weight/reps fields had accessible names but no visible labels. Visible per-set labels now identify units and required reps (`src/lib/training-journal.ts`).
- Invalid workout fields previously relied on browser validation bubbles. They now retain the typed value, show adjacent text, link it with `aria-describedby`, set `aria-invalid`, and focus the first invalid field. Invalid backup imports similarly focus the file field.

### Warnings / degraded access

- The not-found recovery link failed contrast (1.30:1); default utility colors conflicted with imported global link rules. Shared theme roles and the primary recovery treatment now pass.
- Field edges were 2.04:1 and general control edges 1.25:1. Interactive edges now exceed 3:1.
- Placeholder color had no explicit role. Measured Chromium default was 4.52:1 (not a failure in this current browser); explicitly themed placeholder color now measures 6.44:1, avoiding reliance on browser defaults.
- Journal History search changed results without announcing the count. A debounced polite status announces matching workouts without repeating private search text.
- Saved-change status is debounced; move/set/error messages are announced. Status messages now remain in document flow, avoiding focused-control obstruction.
- Non-journal pages lacked consistent header/navigation landmarks, recovery pages lacked main, and journal sidebar status was a second footer landmark. The shell now provides one skip link and footer, pages provide one main, shared PageHeader provides navigation, and sidebar status is not a footer.
- New-tab links now say they open a new tab. Required notice fields say “required.” Prior-set result links now have 24px minimum height.
- Dark theme had not themed the journal palette; theme roles now cover text, fields, controls, status, focus and errors. No new theme toggle was added.
- Native dialogs preserve their browser modal behavior, Escape and focus restoration. After a re-render, focus returns to the replacement opener or main. No hand-written focus trap was introduced.

### Informational / already satisfied

- `html lang="en"`, unique content-page metadata, one h1, sequential headings, informative screenshot alt text and decorative icon alternatives existed. Journal document title now follows its current hash view.
- Status badges and done toggles have text or symbols plus pressed state, not color alone.
- No drag-and-drop blocks, progress graphs, handbook videos, account deletion or individual session/block deletion exist. Those requests are not needed for nonexistent features. Existing session moves use an accessible date dialog and announce the result; existing all-data deletion and sample reset have confirmation.
- Native number, search, date, file, select, radio and checkbox controls remain. There are no email/name/password fields requiring autocomplete.
- Existing reduced-motion behavior is preserved and extended to all page animations/transitions. No flashing feature was found.

## Every image / alternative text

| Image | Where displayed | Alternative text |
| --- | --- | --- |
| Original project notebook mark (`src/assets/journal-mark.svg.asset.json`) | Homepage brand; Contact brand; journal brand; shared PageHeader on Privacy, Consumer Health Data Privacy, Terms, Refunds, Cookies, Accessibility, Your data, first notice and recovery pages | `alt=""` — decorative beside the visible “Training Journal” brand |
| Journal sample illustration (`src/assets/journal-program.png.asset.json`) | Homepage, once | `The journal's 24-week program with training blocks, week selection and planned workout sessions.` |
| Browser icon (`public/favicon.svg`) | Browser tab, not page content | Not an HTML image; no alt attribute applies |
| Lucide interface symbols | Homepage steps/actions and Your data controls | Decorative, `aria-hidden="true"`, with visible action text |

No other informative images, technique imagery or videos are displayed. The original unknown-provenance icon was not changed in this request.

## Measured color pairs

Ratios were measured from rendered CSS colors using sRGB relative luminance (rounded to two decimals). “Before dark” reflects the former dark class, which mostly left the imported light palette in place. These are actual displayed role pairs, not a claim about unused template components.

| Pair | Light before → after | Dark before → after | Required |
| --- | --- | --- | --- |
| Input border / field | 2.04 → **5.30** | 2.04 → **5.87** | 3:1 |
| Interactive control border / page | 1.25 → **4.94** | 1.25 → **6.50** | 3:1 |
| Placeholder / field | 4.52 → **6.44** | 4.52 → **8.39** | 4.5:1 |
| Recovery link text / fill | 1.30 → **10.94** | 11.09 → **11.21** | 4.5:1 |
| Primary button text / fill | 11.98 → **10.94** | 11.98 → **11.21** | 4.5:1 |
| Focus ring / page | 5.95 → **5.95** | 5.95 → **10.87** | 3:1 |
| Body text / page | 12.48 → **12.48** | 12.48 → **14.85** | 4.5:1 |
| Muted text / page | 6.00 → **6.00** | 6.00 → **9.29** | 4.5:1 |
| Error text / page | 6.86 → **6.86** | 6.86 → **9.53** | 4.5:1 |

Existing light body/muted/focus/error roles were retained. Dark theme role changes apply consistently rather than using one-off element color overrides. Control edges, placeholders, recovery text and dark roles are defined in `src/styles.css`.

## Verification

- axe-core 4.14: **84 page/state/theme/width checks, zero violations** for WCAG 2 A/AA, WCAG 2.1 AA, WCAG 2.2 AA and best-practice tags. This includes 320px, 375px and 1280px; light and dark classes; all ten content pages; not-found; Program, History and active workout states.
- Additional axe checks: Move session, Swap movement, Add movement, invalid workout field, invalid import, import confirmation and deletion confirmation: zero violations.
- All content pages have one main, one h1, a first-focusable skip link, English language, descriptive metadata and one shared Accessibility Statement footer link.
- All content pages and the active workout reflow without page-level sideways scrolling at tested widths. Cookie table retains its own keyboard-scrollable container.
- 200%-zoom-equivalent check: 1280px display represented by a 640 CSS-pixel layout viewport with 2x pixel density. All ten pages and active workout passed. This is a layout equivalence test, not a real browser-menu zoom test.
- Target and focus scan at 320px, 375px and 1280px: no visible interactive targets below 24×24px; primary controls are at least 44px tall. After browser focus/scroll settles, no tab-focused control was obscured. Screenshot review covered mobile error, desktop saved results, light/dark statements and workout states.
- Keyboard only at 375px and 1280px: homepage skip and start, required notice checkboxes, Program and Week 4, skip without changing Program/hash/records, opening a session, native date movement, movement select, radio scope using arrow keys, cancellation, start workout, invalid reps focus/retention, 47.5kg and 6 reps, done state, note, finish, reload/readback, History search/count announcement, block filter, backup download, deletion dialog/Escape/return. **No unreachable app controls encountered in this flow.**
- Native dialog cycling never reached a background app control. Headless Chromium can temporarily put focus in browser chrome (`document.body` in DOM) when cycling past the last dialog field; the next Tab returns to the dialog. This is browser modal behavior, not a custom app focus trap.
- Actual backup export, invalid-file rejection, confirmed deletion and validated restore succeeded; the restored added movement read back in the journal.
- Regression suite: **29 tests pass**, including skip preservation, invalid reps preservation/focus, unchanged records, notice acceptance, backup validation, deletion and legal limits. Preview compilation passed.

## Lighthouse lab results

No built-in Lovable Lighthouse runner was exposed. Local Lighthouse 13.7 was run against the sandbox app in headless Chromium with provided (unthrottled) conditions. These are **local lab scores**, not published-site PageSpeed results; the site remains unpublished. Lighthouse `/log` score is for the first-visit notice; active journal states were separately exercised with axe and keyboard tests.

| Page | Accessibility / 100 | Performance / 100 |
| --- | --- | --- |
| `/` | 100 | 100 |
| `/log` (first-visit notice) | 100 | 88 |
| `/your-data` | 100 | 100 |
| `/contact` | 100 | 100 |
| `/privacy` | 100 | 100 |
| `/health-data-privacy` | 100 | 100 |
| `/terms` | 100 | 100 |
| `/refunds` | 100 | 100 |
| `/cookies` | 100 | 100 |
| `/accessibility` | 100 | 100 |

Lighthouse flagged initial notice layout shift, development network dependencies and unavailable back/forward cache restoration. Speed-only restructuring was not implemented because this request restricts layout changes to accessibility needs.

## Known limitations / not verified

- A score of 100 or zero automated violations does not establish complete WCAG conformance. Real NVDA, JAWS, VoiceOver, TalkBack and additional-browser manual testing remains unverified.
- Browser-native date picker and operating-system file chooser vary by platform. Keyboard date entry and the visible file input are tested; operating-system file chooser navigation cannot be automated here. Upload selection in regression testing uses Playwright file selection, followed by real app validation.
- Real browser-menu 200% zoom, published-site performance/hosting behavior, and the unexpected-error recovery screen were not independently triggered/tested. The not-found recovery screen was tested.
- `/accessibility` deliberately describes a target and these limitations, not a certification.
- `TODO(owner): contact email` appears in the Accessibility Statement's Report a problem section and remains elsewhere in shared footer, Contact and legal pages. Reporting is not operational until an email is supplied.
- The exact legal operator placeholder remains: shared footer on every page, Contact, Privacy (Who we are), Cookies (Contact), Consumer Health Data Privacy (coverage and Contact), Terms (acceptance, backups, ownership and Contact), Refunds (Contact) and the first-visit notice. No identity was invented. See `LEGAL_REVIEW_TODOS.md` for every source occurrence.
