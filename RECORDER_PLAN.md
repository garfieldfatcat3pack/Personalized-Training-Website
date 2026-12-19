# Record your workout: current build and next steps

## Existing foundation reused
- `/log`: `src/routes/log.tsx` supplies the existing age/terms gate, desktop rail and mobile top navigation. `src/lib/training-journal.ts` keeps Today, Program, History and Record hash navigation. There are no user accounts or database tables; do not introduce them.
- `src/lib/exercise-catalog.ts`: existing fixed IDs remain unchanged; aliases match requested names without rewriting historical entries.
- `src/lib/journal-data.ts`: existing journal and acceptance keys, schema and backups remain unchanged.
- `src/components/ui/button.tsx` and `src/styles.css`: shared buttons, semantic colors and focus styles.

## Step 2 — exercise picker and preferences (this build)
- Isolated React picker mounted only in Record. Search the existing catalog plus requested starter lifts; today's scheduled exercises rank first, then favorites. The imported demo retains its existing demo calendar.
- Add, rename, favorite/unfavorite, hide/restore and select exercises. Each custom lift has a stable ID independent of its displayed name. Duplicate names (including hidden exercises), invalid names and unavailable storage are handled without overwriting records.
- Read legacy custom names in place. Persist new choices in `training-journal-recorder-exercises-v1`; do not rename/delete any previous key or alter any historical workout entry.
- Custom lifts default to manual reps. Users explicitly select a planned movement profile if desired. Profiles are metadata only: no counter is implemented or active in this build.
- Camera idle; no vision dependency, WASM or model downloaded. No uploads or GitHub calls from the app. GitHub used only to inspect public reference code during development.
- Existing workout backups still contain only their original journal/acceptance data. Exercise preferences are not included yet; the backup screen discloses this limit. Confirmed Delete all my data also removes legacy and new exercise choices.

## Step 3 — camera and recording
- Explicit start/stop and permission flow, secure-context checks, phone camera selection, permission-denied/missing-camera handling and track cleanup on navigation/unmount. Video remains on device; no default permanent video storage.
- Agree recording retention and local review/discard behavior before implementation. Update privacy/storage/accessibility disclosures with the actual behavior before exposing camera capture. No body/face analysis here.

## Step 4 — on-device body pose and rep estimates
- Google's pretrained MediaPipe Pose Landmarker (`@mediapipe/tasks-vision`), 33 estimated normalized/world body landmarks. Pin package/model versions; self-host official model and WASM assets after checking applicable terms. Load only after explicit start, never at page import or idle picker render.
- Follow the Google Web guide: `FilesetResolver`, `PoseLandmarker.createFromOptions`, `runningMode: "VIDEO"`, `detectForVideo` with monotonic frame timestamps. Web inference is synchronous; use a worker where practical, skip duplicate frames and measure phone responsiveness.
- Counters consume joints over time per explicitly selected movement profile. Test confidence/visibility/presence gating, occlusion, left/right orientation, pauses, partial reps, setup/unrack motions and transitions. Keep manual correction available; uncertain frames do not count as reps. Validate every profile independently before calling it supported for estimation.
- Body-only overlay idea from React reference: align canvas to the video's actual aspect ratio and transforms, mirror both consistently, draw body connectors and landmarks, dispose camera/model/animation resources. Do not include face emotion, face mesh, particles or replace this app's framework/styling.
- No substantial reference code copied in Step 2. If substantial MIT demo code is copied later, include its actual copyright and permission notice after inspecting LICENSE.

## Step 5 — separate plate/bar-path tracker
- Guided image tracker implemented as "Tap to track bar": tap the near plate or sleeve, preview the yellow lock, then record timestamped normalized 2D points. Local zero-mean template matching uses a slowly updated patch plus original-patch drift check; flat, covered, out-of-frame, stale or resized frames terminate the segment. Retapping starts a new segment, and replay lists gaps and shows disconnected trails. No body landmarks feed this tracker.
- Points and clips stay in memory in the current tab, never journal storage or uploads. Sets still record with no lock. Only image paths and elapsed seconds are shown; physical distance and speed require future calibration. Real-phone validation remains outstanding.
- Track the visible plate in a separate tracker, not a wrist/body landmark as a proxy. Require an explicit target and camera alignment; account for occlusion and perspective. Do not claim velocity or metric travel without calibration and validation. Scope supported lifts only after testing.

## Step 6 — save confirmed sets and backups
- User reviews/corrects reps and enters load, then chooses a session. Save confirmed numbers to the existing journal schema, preserving old records; never overwrite unrelated sessions. Include exercise choices in a versioned backup/data-control design before claiming comprehensive export/deletion. Qualified coach/lawyer review remains external.

## Standard push-up estimate
- The browser-safe counter consumes native-pixel named joints and monotonic timestamps, independent of camera/React. It starts with the actual recording, not setup or countdown; it establishes a visible near-side top, then stable descent, bottom, ascent and return.
- Separate elbow thresholds (160° top, 145° descent, 105° bottom, 120° ascent), body-scaled shoulder-to-hand movement, a 150 ms / three-sample stability window, and planted-hand checks reject partial pulses and knee-only motion. These are provisional engineering thresholds, not validated coaching standards.
- Missing near-side shoulder/elbow/wrist/hip/ankle, ambiguity, inference errors, stale frames or framing changes discard the incomplete cycle and require another top. Completed timestamped markers remain in tab only. Review reps can be edited; saving to history is still a separate step.
- Actual accuracy and phone performance need physical-device trials before expanding to more counters.

## Reference review
- Official guide: https://developers.google.com/edge/mediapipe/solutions/vision/pose_landmarker?tab=Web (browser setup, landmark definitions, timestamps, visibility/presence and drawing API).
- Official web sample: https://google-ai-edge.github.io/mediapipe-samples-web/#/vision/pose_landmarker — future targeted camera/overlay reference, not imported into the app.
- React demo: https://github.com/sumitsahoo/mediapipe-pose-estimation — README, pose hook and detector inspected using **jesse's GitHub API**. Overlay/lifecycle ideas only; no face features, dependencies or code copied.
- Uploaded `README_3.md` and `README_3-2.md` are duplicate barbell-cv READMEs. This is a Python desktop webcam/color-marker tool with codec requirements, not a browser package. Excluded; no files installed or copied. Its own README warns about false reps and limited validation.
- Pose classification/repetition guide is an Android example: conceptual transitions only for later web counters. CFRep footage and training rights must be verified before any paid-product use; no dataset downloaded. MoveNet is a possible future benchmark, not another detector to install now.

## Regression checks and rollback
- At 375px and 1280px: add **Paused bench**, favorite, reload, restore selection/favorite, search aliases, rename, hide/restore and open existing History plus a historical session. Check keyboard focus and no overflow.
- Automated rules: requested catalog, stable IDs, ordering, persistence, custom profiles, legacy keys, no acceptance writes, duplicate/invalid names, malformed/blocked storage and unchanged journal bytes.
- Also check Today, Program/week/session, Build a plan, Your data and first-visit notice. No camera requests, model or WASM downloads during all picker flows.
- To restore the earlier app, use Lovable's version history and select the previous Record-tab version. Export your workout backup first. The added preferences key remains separate and is not erased by restoring code.

## Risks
- Browser-only choices can be lost when site storage is cleared and are not currently included in workout backups. No cross-device/account persistence exists.
- Camera/model loading, plate tracking and rep accuracy need distinct implementations and tests; adding them together would make regressions harder to isolate. This build isolates the Record UI first.
- Phone performance, real-world counting accuracy, camera permissions and model license/asset checks are not verified by an idle exercise picker. Do not promote this as form/safety evaluation or guaranteed rep accuracy.

## Verification completed in this build
- All 89 automated tests passed, including ten new exercise-choice rule tests and one deletion-coverage test; preview compilation reports OK.
- Live browser tests passed at 375px and 1280px: age/terms acceptance, record a real 47.5 kg × 6 rep set, add Paused bench, favorite/reload/readback, alias search, rename, hide/restore, explicit bench profile/reload, duplicate rejection and unchanged saved journal bytes. History opened the same recorded set afterward. Today, Program, plan, Your data, Privacy and Cookies each rendered without page overflow.
- Camera calls: zero. Model/WASM/MediaPipe requests: zero. Runtime errors in the end-to-end checks: zero.
- Keyboard selection and favorite activation retained focus; another tab's unfavorite refreshed the first tab; blocked writes showed a fixed error without overwriting choices; malformed saved choices remained intact and disabled saving. Delete dialog Escape left data intact; confirmed deletion removed exercise preferences and returned the journal to its notice.
- Phone/desktop screenshots inspected for picker, history and failure states. Initial three automated failures were test assumptions that collided with the existing Paused bench press catalog entry, not missing functionality; assertions were corrected to test unique rename and ID-based hiding. A browser failure-simulation script also needed a correction before the blocked-storage check could run; the corrected check passed.
- No imported reference package, source, model, dataset or runtime API integration was added. The reviewed demo uses static vision imports, face features and arbitrary error logging, so copying it wholesale would violate this project's idle/privacy boundaries. Only overlay and lifecycle concepts are retained for later work.
- Existing owner placeholders remain unresolved and unchanged: legal business name in Privacy's operator section and Cookies' contact section; contact email and mailing address remain as previously disclosed. No new business facts were invented.
## Bench-press profile (first barbell counter)
- Reuses the assigned `bench` profile, including custom paused-bench variants. Nothing changes in workout keys, schema or historical records.
- `lib/bench-counter.ts` is a pure, browser-safe state machine independent of camera and pose inference. It arms during the active set after a steady, visible, straight-arm unracked top (500 ms). The near shoulder/elbow/wrist supply elbow angle and native-pixel wrist displacement, normalized by observed arm length.
- Pose and tapped equipment each have a descent/bottom-reversal/return cycle with hysteresis and a three-sample/150 ms stability window. A deep bottom pause is allowed; pulses, half reps and repeated timestamps cannot add a rep. Sideways top travel disarms to exclude unrack/rerack. These are provisional engineering heuristics, not validated competition judging.
- Both reliable signals must confirm overlapping cycles with compatible bottom/finish timing. Disagreement flags the stretch rather than adding a rep. Pose-only estimates say **Body tracking**; tapped-point-only fallback is separately labelled. Missing/stale signals discard their incomplete cycle. Total loss marks a review stretch and requires a new top hold; rotation resets both baselines.
- Estimated reps retain start/bottom/finish milliseconds since recording began and the signal source. Clip review allows a corrected total and lists review stretches. Camera/object-URL cleanup is unchanged. Raw segmented bar points remain untouched in existing replay, never smoothed or replaced by count decisions. No physical distance or speed is inferred.
- Accuracy with a real bench, rack, spotter, long pauses or imperfect side views remains unverified. No physical phone was available. Reliable exclusion of rack motion cannot be guaranteed from these signals; review the clip. Saving reviewed sets to history remains outside this step.
