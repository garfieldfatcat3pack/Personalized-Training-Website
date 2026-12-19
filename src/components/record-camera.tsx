import { useEffect, useRef, useState } from "react";
import { Activity, Camera, CameraOff, Circle, Crosshair, ExternalLink, RotateCcw, Square, Trash2, X } from "lucide-react";
import { Button } from "./ui/button";
import { PoseOverlay } from "./pose-overlay";
import { BarTrackOverlay } from "./bar-track-overlay";
import { BarTrackReplay } from "./bar-track-replay";
import { BAR_STATE_TEXT, createTrail, type BarLockState, type TrackedPath } from "../lib/bar-tracker";
import { createPoseFeed } from "../lib/pose-tracking";
import { createPushUpCounter, type PushUpState } from "../lib/push-up-counter";
import { createBenchCounter, EMPTY_BENCH, BENCH_SOURCE_TEXT, type BenchState, type BarSample } from "../lib/bench-counter";
import type { MovementProfile } from "../lib/recorder-exercises";
import {
  CAMERA_MESSAGES, COUNTDOWN_OPTIONS, classifyCameraError, formatElapsed, pickRecordingFormat,
  type CameraProblem, type RecorderSupport,
} from "../lib/camera-recording";

type Phase = "idle" | "requesting" | "preview" | "countdown" | "recording" | "review";
type Facing = "user" | "environment";

function isEmbedded() { try { return window.self !== window.top; } catch { return true; } }

export function RecordCamera({ exerciseName, profile = "manual", barbell = false }: { exerciseName: string; profile?: MovementProfile; barbell?: boolean }) {
  const [phase, setPhase] = useState<Phase>("idle");
  const [facing, setFacing] = useState<Facing>("environment");
  const [delay, setDelay] = useState<number>(5);
  const [remaining, setRemaining] = useState(0);
  const [elapsed, setElapsed] = useState(0);
  const [problem, setProblem] = useState<CameraProblem | null>(null);
  const [notice, setNotice] = useState("");
  const [clip, setClip] = useState<{ url: string; type: string } | null>(null);
  const [support, setSupport] = useState<RecorderSupport>({ mode: "preview-only" });
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const requestRef = useRef(0);
  const timerRef = useRef<number | undefined>(undefined);
  const clipRef = useRef<string | null>(null);
  const phaseRef = useRef<Phase>("idle");
  phaseRef.current = phase;
  const [tracking, setTracking] = useState(false);
  const [trackFailed, setTrackFailed] = useState(false);
  const feedRef = useRef(createPoseFeed());
  const counterRef = useRef(createPushUpCounter());
  const [repState, setRepState] = useState<PushUpState>({ count: 0, phase: "acquiring", markers: [] });
  const [reviewReps, setReviewReps] = useState("0");
  const [estimated, setEstimated] = useState(false);
  const pushUp = profile === "push-up";
  const bench = profile === "bench";
  const benchRef = useRef(createBenchCounter());
  const [benchState, setBenchState] = useState<BenchState>(EMPTY_BENCH);
  const [barMode, setBarMode] = useState(false);
  const [barState, setBarState] = useState<BarLockState>("none");
  const [barReset, setBarReset] = useState(0);
  const [barPath, setBarPath] = useState<TrackedPath | null>(null);
  const trailRef = useRef(createTrail());
  const recStartRef = useRef<number | null>(null);
  const barModeRef = useRef(false);
  barModeRef.current = barMode;
  useEffect(() => {
    const counter = counterRef.current;
    const unsubscribe = feedRef.current.subscribe(frame => {
      if (phaseRef.current !== "recording") return;
      if (pushUp) setRepState(counter.update(frame));
      if (bench) setBenchState(benchRef.current.updatePose(frame));
    });
    const unlost = feedRef.current.onLost(() => {
      counter.lost();
      if (phaseRef.current === "recording") {
        if (pushUp) setRepState(counter.snapshot());
        if (bench) { benchRef.current.poseLost(); setBenchState(benchRef.current.snapshot()); }
      }
    });
    return () => { unsubscribe(); unlost(); counter.stop(); benchRef.current.stop(); };
  }, [pushUp, bench]);
  function barSample(sample: BarSample | null, timestamp: number) {
    if (bench && phaseRef.current === "recording") setBenchState(benchRef.current.updateBar(sample, timestamp));
  }
  function barStatus(state: BarLockState) {
    setBarState(state);
    if (state !== "locked") barSample(null, performance.now());
  }
  const embedded = typeof window !== "undefined" && isEmbedded();

  function clearTimer() { if (timerRef.current !== undefined) { window.clearInterval(timerRef.current); timerRef.current = undefined; } }
  function releaseCamera() {
    counterRef.current.stop();
    benchRef.current.stop(performance.now());
    setTracking(false);
    requestRef.current++; // any permission arriving later is released on arrival
    clearTimer();
    streamRef.current?.getTracks().forEach(t => t.stop());
    streamRef.current = null;
    if (videoRef.current) videoRef.current.srcObject = null;
  }
  function revokeClip() { if (clipRef.current) URL.revokeObjectURL(clipRef.current); clipRef.current = null; setClip(null); }

  async function openCamera(nextFacing: Facing) {
    setProblem(null); setNotice("");
    if (!window.isSecureContext) { setProblem("insecure"); return; }
    if (!navigator.mediaDevices?.getUserMedia) { setProblem("unsupported"); return; }
    releaseCamera();
    const id = ++requestRef.current;
    setPhase("requesting");
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: { ideal: nextFacing } } });
      if (id !== requestRef.current) { stream.getTracks().forEach(t => t.stop()); return; }
      streamRef.current = stream;
      stream.getVideoTracks().forEach(t => t.addEventListener("ended", () => {
        if (streamRef.current === stream && phaseRef.current !== "recording") { releaseCamera(); setPhase("idle"); setProblem("busy"); }
      }));
      setSupport(pickRecordingFormat(typeof MediaRecorder === "undefined" ? undefined : MediaRecorder));
      setPhase("preview");
    } catch (error) {
      if (id !== requestRef.current) return;
      setPhase("idle"); setProblem(classifyCameraError(error, embedded));
    }
  }

  // Attach the live stream once the video element is on screen.
  useEffect(() => {
    const v = videoRef.current;
    if (v && streamRef.current && (phase === "preview" || phase === "countdown" || phase === "recording") && v.srcObject !== streamRef.current) {
      v.srcObject = streamRef.current; v.play().catch(() => undefined);
    }
  }, [phase]);

  function startCountdown() {
    setNotice(""); setRemaining(delay); setPhase("countdown");
    const end = Date.now() + delay * 1000;
    clearTimer();
    timerRef.current = window.setInterval(() => {
      const left = Math.ceil((end - Date.now()) / 1000);
      if (left <= 0) { clearTimer(); beginRecording(); } else setRemaining(left);
    }, 200);
  }
  function cancelCountdown() { clearTimer(); setPhase("preview"); setNotice("Countdown cancelled."); }

  function beginRecording() {
    const stream = streamRef.current;
    if (!stream || support.mode !== "record") { setPhase("preview"); return; }
    let recorder: MediaRecorder;
    try { recorder = support.mimeType ? new MediaRecorder(stream, { mimeType: support.mimeType }) : new MediaRecorder(stream); }
    catch { setSupport({ mode: "preview-only" }); setPhase("preview"); return; }
    chunksRef.current = [];
    recorder.ondataavailable = e => { if (e.data.size) chunksRef.current.push(e.data); };
    recorder.onstop = () => {
      const type = recorder.mimeType || support.mimeType || "video/webm";
      const blob = new Blob(chunksRef.current, { type });
      chunksRef.current = []; recorderRef.current = null;
      benchRef.current.stop(performance.now());
      setBenchState(benchRef.current.snapshot());
      setReviewReps(String(bench ? benchRef.current.snapshot().count : counterRef.current.snapshot().count));
      const start = recStartRef.current; recStartRef.current = null;
      setBarPath(barModeRef.current && start !== null ? { segments: trailRef.current.snapshot(), durationMs: Math.round(performance.now() - start), width: videoRef.current?.videoWidth ?? 0, height: videoRef.current?.videoHeight ?? 0 } : null);
      trailRef.current.reset(); setBarState("none");
      releaseCamera();
      if (!blob.size) { setPhase("idle"); setNotice("No footage was captured. Enable the camera and try again, or enter reps manually."); return; }
      revokeClip();
      const url = URL.createObjectURL(blob); clipRef.current = url;
      setClip({ url, type }); setPhase("review");
    };
    recorder.onerror = () => { setNotice("Recording stopped unexpectedly."); try { recorder.stop(); } catch { /* already stopped */ } };
    recorderRef.current = recorder;
    recorder.start(1000);
    trailRef.current.reset(); recStartRef.current = performance.now();
    benchRef.current.start(recStartRef.current);
    if (!bench || !tracking) benchRef.current.stop();
    setBenchState(benchRef.current.snapshot());
    const useCounter = (pushUp || bench) && tracking;
    setEstimated(useCounter);
    counterRef.current.start(performance.now());
    if (!useCounter) counterRef.current.stop();
    setRepState(counterRef.current.snapshot());
    phaseRef.current = "recording";
    const started = Date.now(); setElapsed(0); setPhase("recording");
    timerRef.current = window.setInterval(() => {
      setElapsed(Date.now() - started);
      if (bench) setBenchState(benchRef.current.advance(performance.now()));
    }, 250);
  }
  function endSet() { benchRef.current.stop(performance.now()); setBenchState(benchRef.current.snapshot()); counterRef.current.stop(); phaseRef.current = "review"; clearTimer(); const r = recorderRef.current; if (r && r.state !== "inactive") r.stop(); }

  function discard(message: string) { revokeClip(); setBarPath(null); setBenchState(EMPTY_BENCH); setRepState({ count: 0, phase: "acquiring", markers: [] }); setEstimated(false); setPhase("idle"); setNotice(message); }
  function retake() { revokeClip(); setBarPath(null); setBenchState(EMPTY_BENCH); setRepState({ count: 0, phase: "acquiring", markers: [] }); setEstimated(false); void openCamera(facing); }
  function stopCamera() { releaseCamera(); setPhase("idle"); }
  function switchCamera(next: Facing) { setFacing(next); if (phase === "preview") void openCamera(next); }

  // Backgrounding: finish an active set, release an idle preview.
  useEffect(() => {
    const onVisibility = () => {
      if (document.visibilityState !== "hidden") return;
      if (phaseRef.current === "recording") { setNotice("The app went to the background, so the set ended. Review the clip below."); endSet(); }
      else if (phaseRef.current === "countdown" || phaseRef.current === "preview" || phaseRef.current === "requesting") {
        releaseCamera(); setPhase("idle"); setNotice("Camera turned off because the app went to the background.");
      }
    };
    document.addEventListener("visibilitychange", onVisibility);
    return () => document.removeEventListener("visibilitychange", onVisibility);
  }, []);

  // Leaving the tab or page: stop recording without keeping data, release tracks and clip URL.
  useEffect(() => () => {
    const r = recorderRef.current;
    if (r) { r.onstop = null; r.ondataavailable = null; if (r.state !== "inactive") try { r.stop(); } catch { /* ignore */ } }
    releaseCamera();
    if (clipRef.current) URL.revokeObjectURL(clipRef.current);
  }, []);

  const live = phase === "preview" || phase === "countdown" || phase === "recording";
  const showStandalone = problem === "embedded" || problem === "insecure" || (problem === "denied" && embedded);
  const standaloneUrl = typeof window !== "undefined" ? window.location.href.replace(/^http:\/\/(?!localhost)/, "https://") : "";

  return <section className="record-camera stack" aria-labelledby="camera-title">
    <h2 id="camera-title">Film your set</h2>
    <p className="muted">Filming: <strong>{exerciseName}</strong></p>
    {pushUp && <div className="record-tip stack">
      <svg viewBox="0 0 360 140" width="360" height="140" className="push-up-framing" role="img" aria-label="Side view framing: shoulder, elbow, wrist, hip and ankle visible in a straight-arm push-up.">
        <path d="M20 124H340M92 46L208 69L320 114M92 46L88 82L84 120" />
        <circle cx="69" cy="39" r="15" /><circle cx="92" cy="46" r="4" /><circle cx="88" cy="82" r="4" /><circle cx="84" cy="120" r="4" /><circle cx="208" cy="69" r="4" /><circle cx="320" cy="114" r="4" />
      </svg>
      <p>Standard push-up: use a side or slight three-quarter view. Keep your near shoulder, elbow, wrist, hip and ankle in frame. Enable body tracking, then start your set in a clearly visible straight-arm top position.</p>
    </div>}
    {bench && <div className="record-tip stack">
      <p>Barbell bench press: film side-on with the phone standing still. Keep the near plate, shoulder, elbow and wrist visible. Enable body tracking; optionally use Tap to track bar on the near plate or sleeve.</p>
      <p>After recording starts, hold the unracked bar steady at the top until the counter arms. Lower, pause or reverse at the bottom, then press back to the top. Unracking, reracking and half reps are not counted.</p>
    </div>}
    {phase === "idle" && <>
      <p className="record-tip">Framing tip: stand the phone sideways at hip height, 2–3 m away, so your whole body and the bar stay in view.</p>
      <fieldset className="record-facing"><legend>Camera</legend>
        <label><input type="radio" name="facing" checked={facing === "environment"} onChange={() => switchCamera("environment")} /> Rear</label>
        <label><input type="radio" name="facing" checked={facing === "user"} onChange={() => switchCamera("user")} /> Front</label>
      </fieldset>
      <Button variant="journal" onClick={() => void openCamera(facing)}><Camera />Enable camera</Button>
      <p className="muted aside-label">Video only, no sound. Footage stays on this device and is not uploaded or saved.</p>
    </>}
    {phase === "requesting" && <p role="status">Waiting for camera permission…</p>}
    {problem && <div className="record-problem stack" role="alert">
      <p className="error">{CAMERA_MESSAGES[problem]}</p>
      {showStandalone && <a className="button" href={standaloneUrl} target="_blank" rel="noopener noreferrer"><ExternalLink aria-hidden="true" />Open standalone page (HTTPS)</a>}
      <a className="button" href="#today">Enter reps manually</a>
    </div>}
    {live && <div className="record-stage">
      <video ref={videoRef} className={facing === "user" ? "record-video mirrored" : "record-video"} muted playsInline autoPlay aria-label="Live camera preview" />
      {tracking && <PoseOverlay video={videoRef} mirrored={facing === "user"} feed={feedRef.current} nearSide={pushUp || bench} onFailed={() => { setTracking(false); setTrackFailed(true); }} />}
      {barbell && barMode && <BarTrackOverlay video={videoRef} mirrored={facing === "user"} trail={trailRef.current} recordStart={() => recStartRef.current} onState={barStatus} onSample={barSample} resetSignal={barReset} />}
      {phase === "countdown" && <div className="record-countdown" aria-live="assertive">{remaining}</div>}
      {phase === "recording" && <div className="record-rec" role="timer" aria-live="off"><Circle aria-hidden="true" fill="currentColor" />REC {formatElapsed(elapsed)}</div>}
    </div>}
    {phase === "recording" && pushUp && <div className="push-up-count" role="status" aria-live="polite" aria-atomic="true"><strong>{repState.count}</strong><span>estimated reps</span><p>{!estimated ? "Body tracking is off. Enter your reps at review." : repState.phase === "acquiring" ? "Waiting for a clearly visible top position." : repState.phase === "bottom" ? "Bottom reached. Return to the top." : repState.phase === "top" ? "Top position ready." : "Rep in progress."}</p></div>}
    {phase === "recording" && bench && <div className="push-up-count" role="status" aria-live="polite" aria-atomic="true">
      <strong>{benchState.count}</strong><span>estimated reps</span>
      <p>{!estimated ? "Body tracking is off. Enter your reps at review." : benchState.signals === "none" ? "Hold the unracked bar steady at the top with your near shoulder, elbow and wrist visible." : `${BENCH_SOURCE_TEXT[benchState.signals]} · ${benchState.phase === "top" ? "Armed at the top." : benchState.phase === "descending" ? "Lowering. Reach a distinct bottom, then press." : benchState.phase === "ascending" ? "Pressing. Return to the top." : "Reacquiring the top."}`}</p>
      {!!benchState.review.length && <p>{benchState.review.length} {benchState.review.length === 1 ? "stretch needs" : "stretches need"} review. Check the clip after the set.</p>}
    </div>}
    {live && barbell && barMode && <div className="bar-track-panel stack">
      <p role="status" aria-live="polite"><strong>Tap to track bar:</strong> {barState === "locked" ? (phase === "recording" ? "Following the tapped point." : "Locked. Move the bar a little: the yellow dot should stay on the point you tapped. If it does not, tap again.") : BAR_STATE_TEXT[barState]}</p>
      {phase === "preview" && <p className="muted aside-label">Film from the side with the phone standing still. You can start the set without a lock; the clip still records. Tracking runs on this device, and the points stay in this tab with the clip.</p>}
    </div>}
    {phase === "preview" && <div className="stack">
      {trackFailed && <p className="record-mode" role="alert">Body tracking could not load on this device. The camera preview still works; enter reps manually after your set. <a href="#today">Enter reps manually</a></p>}
      <p className="muted aside-label">Body tracking runs on this device. Video frames and joint positions are never uploaded or saved. Skeleton positions are estimates, not medical or safety advice.</p>
      {support.mode === "preview-only" && <p className="record-mode" role="status">Preview-only mode: live video works, but this browser cannot record it. Enter reps manually after your set.</p>}
      <fieldset className="record-facing"><legend>Camera</legend>
        <label><input type="radio" name="facing-live" checked={facing === "environment"} onChange={() => switchCamera("environment")} /> Rear</label>
        <label><input type="radio" name="facing-live" checked={facing === "user"} onChange={() => switchCamera("user")} /> Front</label>
      </fieldset>
      <label htmlFor="record-delay">Countdown before recording</label>
      <select id="record-delay" value={delay} onChange={e => setDelay(Number(e.target.value))}>
        {COUNTDOWN_OPTIONS.map(s => <option key={s} value={s}>{s} seconds</option>)}
      </select>
      <div className="actions">
        <Button variant="journal" disabled={support.mode !== "record"} onClick={startCountdown}><Circle />Start set</Button>
        <Button variant="journalOutline" aria-pressed={tracking} onClick={() => { setTrackFailed(false); setTracking(t => !t); }}><Activity />{tracking ? "Stop body tracking" : "Enable body tracking"}</Button>
        {barbell && <Button variant="journalOutline" aria-pressed={barMode} onClick={() => { setBarState("none"); setBarMode(m => !m); }}><Crosshair />Tap to track bar</Button>}
        {barbell && barMode && barState === "locked" && <Button variant="journalOutline" onClick={() => setBarReset(n => n + 1)}><X />Clear lock</Button>}
        <Button variant="journalOutline" onClick={stopCamera}><CameraOff />Turn camera off</Button>
        {support.mode !== "record" && <a className="button" href="#today">Enter reps manually</a>}
      </div>
    </div>}
    {phase === "countdown" && <Button variant="journalOutline" onClick={cancelCountdown}><X />Cancel countdown</Button>}
    {phase === "recording" && <Button variant="journal" className="record-end" onClick={endSet}><Square fill="currentColor" />End set</Button>}
    {phase === "review" && clip && <div className="stack">
      {barPath ? <BarTrackReplay clipUrl={clip.url} label={`Recorded set: ${exerciseName}`} path={barPath} />
        : <video className="record-video" src={clip.url} controls playsInline aria-label={`Recorded set: ${exerciseName}`} />}
      {(pushUp || bench) && <div className="stack">
        <p>{estimated ? `Estimated count: ${bench ? benchState.count : repState.count}. Review the clip and correct it below.` : "No automatic estimate. Enter your reps below."}</p>
        <label htmlFor="review-reps">Reps for this set</label>
        <input id="review-reps" type="number" min="0" step="1" value={reviewReps} onChange={e => setReviewReps(e.target.value)} />
        {(!/^\d+$/.test(reviewReps) || !Number.isSafeInteger(Number(reviewReps))) && <p className="error" role="alert">Enter a whole number of zero or more.</p>}
        <p className="muted aside-label">This correction stays with this clip in this tab. It is not saved to workout history.</p>
        {pushUp && !!repState.markers.length && <ul aria-label="Estimated rep markers">{repState.markers.map(m => <li key={m.rep}>Rep {m.rep} · {(m.elapsedMs / 1000).toFixed(1)} s</li>)}</ul>}
      </div>}
      {bench && <div className="stack">
        <h3>Bench-press review</h3>
        <p>Times are measured from the start of recording. Conflicting signals and stretches where both signals were lost are not counted. Check these stretches in the clip and correct the total above.</p>
        {!!benchState.reps.length && <ul aria-label="Bench-press rep times">{benchState.reps.map(r => <li key={r.rep}>Rep {r.rep} · Start {(r.startMs / 1000).toFixed(1)} s · Bottom {(r.bottomMs / 1000).toFixed(1)} s · Finish {(r.finishMs / 1000).toFixed(1)} s · {BENCH_SOURCE_TEXT[r.source]}</li>)}</ul>}
        {!!benchState.review.length && <ul aria-label="Bench-press stretches to review">{benchState.review.map((r, i) => <li key={i}>Review {(r.fromMs / 1000).toFixed(1)} s to {(r.toMs / 1000).toFixed(1)} s · {r.reason === "conflict" ? "Reliable body and bar signals disagreed." : "Both signals were lost."}</li>)}</ul>}
        {!benchState.review.length && <p>No conflict or total-loss stretches were flagged. That does not confirm the estimate is correct.</p>}
        <p className="muted aside-label">The raw observed bar trace remains in Tap to track bar: replay when that mode was enabled. Rep counting never smooths, cuts or replaces those points. Estimates and review marks stay in this tab, not workout history.</p>
      </div>}
      <p className="muted aside-label">This clip exists only in this tab. It disappears when you discard it or leave Record.</p>
      <div className="actions">
        <Button variant="journal" onClick={retake}><RotateCcw />Retake</Button>
        <Button variant="journalOutline" onClick={() => discard("Clip discarded.")}><Trash2 />Discard</Button>
      </div>
    </div>}
    <p role="status" aria-live="polite">{notice}</p>
    <p className="muted aside-label">{pushUp ? "Standard push-up rep counts are estimates. Other variations and bar paths are not supported." : bench ? "Bench-press reps are estimates, including custom exercises assigned the Bench press profile. Body tracking is used on its own when the bar lock is unavailable; reliable body and bar signals are combined when both are present. No calibrated distance or speed is available." : barbell ? "Automatic reps for this movement are not active yet. Tap to track bar follows one tapped point in the camera picture; measured bar paths, distance and speed are not available." : "Automatic reps for this movement and bar paths are not active yet."} Estimates are a training aid, not medical or safety advice.</p>
  </section>;
}
