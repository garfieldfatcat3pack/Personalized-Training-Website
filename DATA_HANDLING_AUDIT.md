# Browser-only data audit

Checked 2026-12-05. The site is not published. Visitor analytics is enabled and click tracking is disabled, verified through project settings. No settings were changed by this task.

## Saved journal fields

Key: `training-program-demo-browser-v1` (unchanged).

- `version`: identifies the journal format.
- `sessions[]`: 72 sessions in the existing program.
- Session `id`, `week`, `title`, `date`: navigation, grouping, search and scheduling.
- Session `status`: Planned, In progress or Completed; drives editing and history.
- Session `plan[]`: movement `id`, `name`, `unit`, and `target` (`sets`, `reps`, `load`); used for previews, swaps and workout targets.
- Session `log[]`: movement `id`, `name`, `unit`, `target` (or null for added movements), `sets[]` (`reps`, `load`, `done`) and `note`; used for editing, history, comparisons and recorded results.

Every existing field is used. None was removed or renamed. No body measurements, images, videos, face points, email addresses, account identifiers or history search queries are saved by the journal. There is no technique analyzer and none was added.

Key: `training-journal-notice-acceptance-v1` (new).

- `acceptedAt`: ISO acceptance timestamp.
- `termsVersion`: accepted Terms version. A version mismatch reopens the notice, without touching the journal. No expiry timer.
- The checked boxes are not separately stored; an acceptance can only be saved after both are checked.

## Cookies and browser storage

| Name | Purpose | Classification | Lifetime |
| --- | --- | --- | --- |
| `training-program-demo-browser-v1` | Requested journal records | Strictly necessary localStorage | Until the user deletes it or the browser clears it |
| `training-journal-notice-acceptance-v1` | Required age/Terms notice acceptance | Strictly necessary localStorage | Until deleted; a changed Terms version requires confirmation |
| `tsr-scroll-restoration-v1_3` | Page-navigation identifiers and scroll positions; no workout fields or notes | Strictly necessary sessionStorage | Tab session; browser session recovery may restore it |
| `__dpl` (or `__Host-dpl` on enterprise hosting) | Lovable's published-site version consistency | Strictly necessary hosting cookie | At most 7 days, platform-managed |

Correction from the later review: navigation sessionStorage key `tsr-scroll-restoration-v1_3` was observed after navigating, scrolling and reloading, when `pagehide` persists positions. It can begin before journal acceptance; Delete all my data removes only the two journal localStorage keys. No application cookies were observed in localhost tests. The hosting cookie is documented platform behavior, not a published-site observation; this project is not published. No sign-in, cookie-choice or optional settings key was added. The template's unused Sidebar component is not rendered and sets no cookie here.

No banner or tracking setting was changed. Current settings were read again: visitor analytics enabled, click tracking disabled, site unpublished. Lovable documents cookie-free, device-storage-free statistics and GPC dropping interaction/custom events while basic statistics continue; this site's published requests and signal handling remain unverified. No application ad pixels, session recorders or custom analytics events were found.

## Data leaving the browser

- Training inputs, localStorage records and backup files have no fetch, beacon, analytics-event or upload path. Import reads the selected file locally. Export creates a local JSON Blob.
- Removed the application boundary's `window.__lovableEvents.captureException` call and raw exception serialization. The editor error hook receives a fixed diagnostic and pathname only; no raw thrown value, input, note, number or stack is forwarded by application code.
- Server error interception now discards every console.error argument (including framework strings and objects), retains only an occurrence timestamp and emits a fixed notice. Request middleware and swallowed-response recovery also use fixed notices. Tests exercised thrown failures, swallowed failures and hostile objects without message/stack/cause serialization. Provider-owned logs remain outside this safeguard.
- Lovable still provides basic published-site visit/error statistics. The preview is not counted as published-site analytics. This audit does not claim the platform makes no network requests.
- Browser tests recorded actual requests while entering a unique private test note and numeric load; neither appeared in request URLs or bodies. No external request hosts were observed in localhost tests.
- No automatic expiry, browser-key encryption, accounts, database, sync or training upload was added.

## Domains and outside connections

| Domain / connection | Purpose | Evidence |
| --- | --- | --- |
| The site's own origin | Application pages, files, original icon and journal screenshot through same-origin `/__l5e/assets-v1/` URLs | Source and browser network inspection; localhost tests contacted only `localhost` |
| Lovable's platform-managed analytics/hosting endpoints | Built-in anonymous visit/error statistics and hosting | Analytics enabled in settings. Exact collection hostname is not exposed in app source/settings and cannot be verified before publication; no hostname guessed. |
| `lovable.dev` | External privacy-policy link, opened only if selected | Link in `/privacy` and `/cookies`; not an embed, font or tracking script |

There are no Google Fonts or other font requests (system fonts), YouTube/Vimeo/map/social embeds, ad providers, session recorders or app API integrations. SVG's `http://www.w3.org/2000/svg` namespace is not a network request. Email links open the user's chosen mail application; the contact email is still an owner placeholder.

## Backup controls

Export retains the raw values of both journal keys, including all fields, and adds a backup format version and export timestamp. The dated download is unencrypted. Import strictly validates the envelope, supported schema, all fields, IDs, dates, status, units, numbers and duplicate IDs before presenting a replacement confirmation. It restores training records only: current acceptance belongs to this browser's user, never to the backup. Invalid imports and cancellation do not change storage. Deletion removes both journal keys, not unrelated site storage, hosting cookies, other devices or downloaded backup files.

## Owner placeholders / remaining legal work

See `LEGAL_REVIEW_TODOS.md` for every exact owner/lawyer marker and each current source location, including the Terms and Refund Policy update.

The linked policies document current behavior and unresolved owner details; they are not a guarantee of legal compliance. The separate health-data and refund policies are implemented. The accessibility statement remains outside the current request.

## Three-privacy-page update

Privacy, Consumer Health Data Privacy and Cookie policies include contents, an effective date of December 5, 2026, and a rendered HTML draft-review comment. The shared footer has their exact full labels. Journal logic, storage keys, Terms version and animations were not changed.

The 45-day response and appeal language, non-discrimination, under-13 contact deletion and consent-before-future-health-data-collection language are owner-directed commitments, not automated workflows. No email service or privacy-request handler was invented. Those practices require the owner to establish the process before launch.

### TODO(owner) inventory for this update

| Exact marker | Every location in these pages |
| --- | --- |
| `TODO(owner): legal business name` | Privacy: Who we are; Health policy: Who this policy covers and Contact us; Cookies: Contact; existing shared footer on all pages |
| `TODO(owner): contact email` | Privacy: Who we are, request instructions, appeal instructions, Children; Health policy: Your control and requests, Contact us; Cookies: Contact; existing shared footer |
| `TODO(owner): mailing address` | Privacy: Who we are; Health policy: Contact us |
| `TODO(owner): email correspondence retention period` | Privacy: Information received and retention |
| `TODO(owner): hosting log fields, operator access and retention period` | Privacy: Information received and retention |
| `TODO(owner): email service provider` | Privacy: Service providers |
| `TODO(owner): privacy request verification and appeal contact process` | Privacy: Privacy requests and appeals |
| `TODO(owner): how users will be notified of material privacy policy changes before they take effect` | Privacy: Policy changes; Health policy: If our practices change |

The known US-only audience was used instead of an EU/UK placeholder. No GDPR section, geo-blocking, contact form, automatic policy notification or new tracking was added. The public policies now identify both documented hosting-cookie variants and the observed navigation sessionStorage key, while distinguishing provider documentation from actual published-site verification. Actual hosting-log fields and retention remain unresolved.

## Terms and Refund Policy update

Expanded `/terms` and created `/refunds`, each with contents, “Effective December 5, 2026,” and the rendered lawyer-review comment. Added the prominent Terms fitness disclaimer and a linked short warning to the required journal notice. Both exact footer links appear through the existing root footer.

The Terms acceptance version is now `2026-12-05.2`; neither storage key changed. Previous-version acceptance asks again. Browser tests at 375px and 1280px entered and finished a workout with a local note, 47.5 kg and 6 reps, then confirmed renewed acceptance preserved the entire journal value byte-for-byte and read those results back on screen. Every one of the six footer links was exercised from all nine content pages at both widths (108 link checks). Contents anchors, review comments, age/agreement gating and the linked disclaimer passed with no page errors or horizontal overflow. The latest automated suite has 25 passing tests.

No training behavior, animations, analytics setting, account, payment collection or video feature was changed or added. Subscription safeguards are conditional policy commitments, not working checkout/cancellation controls. The owner chose one-time payments. The Refund Policy now commits to a reply within 5 business days of receipt and issuance of approved refunds within 7 business days of approval, with counting starting on the next business day, excluding weekends and observed U.S. federal holidays. Bank crediting may take longer. These are future operational commitments, not an automated refund system or a guarantee of eligibility. Exact refund terms, operator/contact details, Terms-change notification, governing law and the lawyer's dispute choice still require completion before launch. The current app is not described as free without owner confirmation.