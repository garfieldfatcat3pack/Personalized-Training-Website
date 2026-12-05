# Last-review FAIL/PARTLY fixes — December 5, 2026

Scope: only concrete gaps in the independent review and related swap behavior discovered during verification. PASS features, training storage keys, acceptance version, completed records, analytics settings and sample program were not changed. No plans feature, account, payment collection or cloud storage was added.

## Rules and every affected path

1. Private input and thrown values must never enter error diagnostics. Read server capture, server thrown/swallowed-response recovery, request middleware, root error boundary, browser reporting and backup error handling. Server paths violated this rule and now emit fixed notices; root/browser/backup handling already used fixed messages and was left unchanged. Error capture retains only an occurrence timestamp. No background jobs, database functions or training upload paths exist.
2. Storage disclosures must match what browsing actually saves. Read router scroll restoration, Privacy, Cookies, shared Terms/Refund hosting notice, journal storage, backup/delete controls and health privacy. Navigation stores `tsr-scroll-restoration-v1_3` on pagehide and restores it after reload, before journal acceptance if browsing occurs. Cookies and Privacy now disclose it, its purpose, lifetime and deletion scope. Provider-documented hosting cookie names, analytics and GPC practices are identified as documentation, not independently verified published behavior. Shared hosting notices were corrected too. Journal/delete/backup behavior was not changed.
3. Every recovery page needs keyboard-accessible navigation, main and legal disclosures. Read root 404 and in-app error pages (already follow the rule); standalone catastrophic HTML did not. It now has first-focusable skip, header/nav, one main/h1/footer, legal links, focus styles and light/dark tokens while remaining dependency-free. Browser-tested exact generated HTML served as a mocked 500. Real published catastrophic failure is not claimed.
4. Swaps must offer a valid starting choice and apply to every previewed eligible session, without changing completed workouts. Read the shared swap entry, affected-session filter and both one/future scopes; these cover all blocks and weeks. Default now selects the first nonduplicate option, preserving duplicate validation. Verification found the original movement name mutated after the first update; capturing its name before mutation fixes all later sessions. Tested all six blocks and completed-session preservation. No settled record migration occurs.
5. An example email must never appear to be a working destination. Read Contact, root footer, Privacy (operator, rights, appeal, children), Cookies contact, Health Privacy (rights/contact), Terms (disputes/contact), Refunds (requests/contact), Accessibility reporting and standalone fallback. Removed invalid mailto and render a consistent owner-requested `example@gmail.com`, explicitly example only and not a working contact address. The real channel remains blocked.
6. Displayed icons must have accurate credits. Read homepage and Your data icon imports/rendering and image credits. Added Download, Upload and Trash2 to the Lucide ISC row; no images or icons were replaced. Imported journal rights remain unknown.

## Review-item disposition

| Original item | Status after fixes |
| --- | --- |
| 1 Privacy accuracy | Concrete scroll-storage omission fixed; published verification and owner retention remain PARTLY |
| 3 Every storage key/cookie | Observed key and documented hosting names added; published cookie observation remains PARTLY |
| 4 Banner/GPC | No banner/settings change; qualified documented GPC behavior; published verification remains PARTLY |
| 5 Refunds | No eligibility or contact facts invented; remains PARTLY pending owner |
| 7 Local-only data safeguards | Server diagnostic risk corrected; published-provider verification remains PARTLY |
| 8 Tracking | Current settings read: analytics enabled, clicks disabled; no settings changed; published verification remains PARTLY |
| 10 Recovery accessibility | Concrete standalone fallback gaps fixed; full assistive-technology testing remains PARTLY |
| 12 Contrast | Standalone fallback light/dark axe checks pass; blanket conformance not claimed |
| 13 Keyboard | Swap keyboard flow and recovery verified; real screen-reader/OS chooser testing remains PARTLY |
| 14 Working controls | Swap default and future scope fixed; example mail link removed; real email remains PARTLY |
| 17 Footer/contact | Standalone footer fixed, consistent example disclosure; business identity/contact remain PARTLY |
| 18 Credits | Data-page Lucide credits complete; imported journal rights remain PARTLY |
| 19 Applicable laws | Remains PARTLY pending qualified legal review and real operations |
| 20 Security/legal risks | Broad server serialization and fallback gaps fixed; owner/legal/licensing/hosting limits remain PARTLY |

## Verification

- 36 automated tests across seven files pass, including hostile diagnostic objects, raw thrown/swallowed errors, unchanged successful responses, nonduplicate default and 23-session future swap with completed-session preservation.
- 375px and 1280px: one-session swap saved and read back; then a completed workout read back as 47.5 kg × 6 reps after reload.
- Keyboard future-swap: preview and update of 23 eligible sessions; checked changed plans in all six blocks and equality of all previously completed sessions.
- Standalone HTML fallback: both widths and light/dark system themes, zero axe violations, skip focus without hash change, all seven footer destinations, retry and Home, no page overflow.
- Cookies/Privacy: both widths, real navigation sessionStorage after reload, no pre-acceptance journal writes, mobile keyboard table scrolling, no axe violations.
- Contact/example: 12 page states at both widths, one main, no mailto destinations, explicit non-operational example warning, no horizontal overflow; Contact axe checks pass.
- Terms/Refund shared hosting disclosure: both widths, no axe violations. Data-page SVGs verified as labelled controls with decorative hiding at both widths.
- Existing content-page metadata retained; every content route has its own unique title/description/Open Graph fields. No meaningful absolute cover image is shown, so no image metadata was added.
- No published-site inspection, actual production catastrophic crash, real screen-reader, OS file-chooser or full cross-browser certification claimed. These remain open.

## Still needed

- Owner/team: real monitored email, legal identity and address, operating jurisdiction, refund eligibility/price, email provider/retention, privacy verification/appeal operations, advance policy/Terms change notifications, and imported-journal rights.
- Hosting follow-up: verify actual cookie variant/lifetime, collection domains, GPC requests and provider log fields/access/retention after publication. Do not infer these from analytics documentation.
- Qualified lawyer: state health/privacy, child-contact and accessibility obligations, dispute selection, refunds, IP rights and legal draft review. No certification provided.
- External manual testing: screen readers, other browsers, actual browser zoom and operating-system controls.

Every operator placeholder occurrence is listed in LEGAL_REVIEW_TODOS.md, including the newly covered catastrophic footer.