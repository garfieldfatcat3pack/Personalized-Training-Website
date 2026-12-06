# Goal picker verification

## Implemented
- Homepage “Build my training plan” and journal “Build a plan” lead to `/plan`.
- Four goal-specific presets: body recomposition, bench strength, powerlifting and athletic power.
- 12, 18 or 24 weeks, with three or four workouts per week; full gym or dumbbells/open space where appropriate.
- Bench and powerlifting require barbell equipment. Returning lifters receive fewer foundation sets.
- Every scheduled session contains exercises, sets and reps. Loads remain blank rather than inventing a starting weight. No fictional completions.
- Foundation, Build and Consolidate phases adjust reps; every fourth week and final week reduce sets.
- Clear training-aid limits, warm-up/rest/progression guidance and no guaranteed results, injury assessment, medical advice or meet peaking claims.
- Answers stay in React state until explicit save following current notice acceptance. No new storage keys, requests, URL parameters or analytics events.
- New plans refuse to overwrite any existing value of `training-program-demo-browser-v1`, including empty/damaged records. Users must deliberately manage existing data through Your data; the quiz has no replacement control.
- Existing metadata-free 72-session journals retain the original calendar, sample data and behavior. Goal metadata is optional and backups remain format version 1.
- Goal-plan journal derives dates, session counts, blocks, history weeks and equipment library from the saved plan. Jump swaps stay in the jump category.
- Terms and its acceptance version were not changed. Privacy pages describe the additional on-device choices.

## Evidence
- 75 tests passed across eight files, including 39 goal-plan tests: all 24 goal/duration/frequency combinations, matching movements, equipment restrictions, dates, phases, recovery sets, returning-lifter sets, consent, overwrite refusal, backup validation, deletion and actual journal logging.
- Browser: all four goals at 375px and 1280px, 12/18/24-week examples, three/four-day schedules, explicit notice acceptance, separate plan save, expected session counts, workout recording and readback after reload.
- Recorded test result: 47.5 lb × 6 reps and a synthetic private note; the note did not occur in captured request URLs/bodies. No browser page errors in the eight central flows.
- Goal/results/notice/program/recorded-result views checked with axe in light and dark at both widths; no reported WCAG A/AA violations after themes settled. Schedule and setup views also checked. This is not a WCAG certification or manual screen-reader test.
- Keyboard radio selection, notice acceptance and plan saving; native move/swap/add-movement dialogs; Escape and opener focus restoration.
- Export, import cancellation and validated restore through Your data at both widths; restored workout read back through the journal.
- Legacy sample journal opened and reloaded byte-for-byte unchanged at both widths; quiz did not replace it.
- Screenshots reviewed at both widths. No horizontal overflow. Existing reduced-motion behavior retained; quiz adds no motion.
- Current preview reported `build OK`.

## Not done / external review
- Presets have not been reviewed or endorsed by a qualified coach. Obtain that review before marketing them as professional coaching; they remain generic training aids for experienced adults.
- No nutrition prescription, sprint schedule, sport-skills training, competition taper, simultaneous plans, arbitrary custom program authoring, cloud sync or accounts.
- Existing owner/lawyer placeholders and operational processes remain unresolved; no business facts were invented. Existing legal-business-name markers remain on Privacy (operator) and Consumer Health Data Privacy (scope and contact), among the site's earlier disclosures.
- Real screen-reader, additional browsers, OS controls, published hosting/analytics and legal compliance still need external verification as recorded in the earlier reviews.