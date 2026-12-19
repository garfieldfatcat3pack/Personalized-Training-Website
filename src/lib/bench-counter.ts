// Browser-safe pure bench-press rep counter. Feed native-pixel pose joints, normalized
// tapped-bar points and monotonic milliseconds only; nothing here persists or sends data.
// Thresholds are provisional engineering values, not validated coaching standards.
import type { PoseFrame } from "./pose-tracking";

export type BenchSource = "both" | "pose" | "bar";
export type BenchRep = { rep: number; startMs: number; bottomMs: number; finishMs: number; source: BenchSource };
export type BenchReview = { fromMs: number; toMs: number; reason: "conflict" | "lost" };
export type BenchPhase = "acquiring" | "top" | "descending" | "ascending";
export type BenchState = { count: number; phase: BenchPhase; signals: BenchSource | "none"; reps: BenchRep[]; review: BenchReview[] };
export type BarSample = { x: number; y: number }; // 0..1 of the native frame
export const EMPTY_BENCH: BenchState = { count: 0, phase: "acquiring", signals: "none", reps: [], review: [] };
export const BENCH_SOURCE_TEXT: Record<BenchSource, string> = {
  both: "Body tracking + Tap to track bar",
  pose: "Body tracking",
  bar: "Tap to track bar only",
};

// All distances are fractions of the near arm's length measured at the armed top position.
const HOLD_MS = 500; // steady top needed to arm
const BAR_HOLD_MS = 300;
const STABLE_MS = 150; // a phase change must persist this long, over at least three samples
const FRESH_MS = 500; // a signal older than this is lost
const MATCH_MS = 800; // how long one signal waits for the other to confirm a rep
const STEADY = 0.05;
const DESCENT = 0.12; // leaving the top
const DEPTH = 0.28; // shallower than this is a half rep
const REVERSAL = 0.08; // rise from the deepest point that confirms the bottom
const TOP = 0.08; // back at the top
const SIDEWAYS_TOP = 0.15, SIDEWAYS = 0.35; // unrack / rerack travel
const ARM_ANGLE = 150, STRAIGHT = 140, BENT = 115;

type Cycle = { start: number; bottom: number; finish: number };
/** One signal's top → descent → bottom reversal → top cycle, with entry/exit hysteresis. */
function createCycle() {
  let phase: "top" | "descending" | "ascending" = "top";
  let lastTop = 0, start = 0, max = 0, bottom = 0, bent = false;
  let key = "", since = 0, n = 0;
  const stable = (k: string, t: number) => { if (key !== k) { key = k; since = t; n = 1; return false; } n++; return n >= 3 && t - since >= STABLE_MS; };
  const to = (p: typeof phase) => { phase = p; key = ""; n = 0; };
  return {
    phase: () => phase,
    reset(t: number) { to("top"); lastTop = t; },
    feed(t: number, drop: number, straight: boolean, isBent: boolean): Cycle | null {
      if (phase === "top") {
        if (drop >= DESCENT) { if (stable("down", t)) { to("descending"); start = lastTop; max = drop; bottom = t; bent = isBent; } }
        else { key = ""; n = 0; if (drop <= 0.05) lastTop = t; }
        return null;
      }
      if (phase === "descending") {
        if (isBent) bent = true;
        if (drop > max + 0.01) { max = drop; bottom = t; }
        if (max >= DEPTH && bent && drop <= max - REVERSAL) { if (stable("up", t)) to("ascending"); }
        else if (drop <= TOP && straight) { if (stable("half", t)) { to("top"); lastTop = t; } } // half rep: no count
        else { key = ""; n = 0; }
        return null;
      }
      if (drop <= TOP && straight) {
        if (stable("return", t)) { const finish = since; to("top"); lastTop = t; return { start, bottom, finish }; }
      } else if (drop >= max - 0.03) to("descending");
      else { key = ""; n = 0; }
      return null;
    },
  };
}

type Side = "left" | "right";
type P = { x: number; y: number };
const dist = (a: P, b: P) => Math.hypot(a.x - b.x, a.y - b.y);
function measure(frame: PoseFrame, side: Side) {
  const get = (part: string) => frame.joints.find(j => j.name === `${side}_${part}` && j.visible && j.visibility >= 0.5 && Number.isFinite(j.x) && Number.isFinite(j.y));
  const s = get("shoulder"), e = get("elbow"), w = get("wrist");
  if (!s || !e || !w) return null;
  const a = dist(s, e), b = dist(w, e);
  if (a < 5 || b < 5) return null;
  const angle = Math.acos(Math.max(-1, Math.min(1, ((s.x - e.x) * (w.x - e.x) + (s.y - e.y) * (w.y - e.y)) / (a * b)))) * 180 / Math.PI;
  return { angle, arm: a + b, wrist: { x: w.x, y: w.y }, shoulder: { x: s.x, y: s.y }, confidence: Math.min(s.visibility, e.visibility, w.visibility) };
}

/**
 * Bench-press counter. Arms on a steady straight-arm top, then counts a rep on the completed
 * return to the top. Elbow motion and tapped-bar displacement each run their own cycle; a rep
 * needs both when both are reliable, and disagreements or total loss are marked for review.
 */
export function createBenchCounter() {
  let active = false, started = 0, now = 0, armed = false;
  let count = 0, reps: BenchRep[] = [], review: BenchReview[] = [];
  let side: Side | null = null, scale = 0, dims: { w: number; h: number } | null = null;
  let poseBase: P | null = null, poseSince = 0, poseT = -1, lastPoseTs = -1, hold: (P & { t: number })[] = [];
  let barBase: P | null = null, barSince = 0, barT = -1, barHold: (P & { t: number })[] = [];
  let pending: { from: "pose" | "bar"; cycle: Cycle; deadline: number } | null = null;
  let lostFrom: number | null = null;
  const poseCycle = createCycle(), barCycle = createCycle();

  const rel = (t: number) => Math.max(0, Math.round(t - started));
  const snapshot = (): BenchState => ({
    count, reps: reps.map(r => ({ ...r })), review: review.map(r => ({ ...r })),
    phase: poseBase ? poseCycle.phase() : barBase ? barCycle.phase() : "acquiring",
    signals: poseBase && barBase ? "both" : poseBase ? "pose" : barBase ? "bar" : "none",
  });
  const flag = (c: Cycle) => review.push({ fromMs: rel(c.start), toMs: rel(c.finish), reason: "conflict" });
  const closeLost = (t: number) => { if (lostFrom !== null) { review.push({ fromMs: rel(lostFrom), toMs: rel(t), reason: "lost" }); lostFrom = null; } };
  const checkLost = () => { if (armed && !poseBase && !barBase && lostFrom === null) lostFrom = now; };
  const dropPose = () => { const had = !!poseBase; poseBase = null; side = null; hold = []; if (had) checkLost(); };
  const dropBar = () => { const had = !!barBase; barBase = null; barHold = []; if (had) checkLost(); };
  /** Unrack, rerack or the lifter leaving the position: not a tracking failure, so no review mark. */
  const disarm = () => { poseBase = null; barBase = null; side = null; hold = []; barHold = []; armed = false; lostFrom = null; };
  const barFresh = () => barHold.length > 0 && now - barT <= FRESH_MS;
  const barSteady = (unit: number) => {
    const last = barHold.at(-1), first = barHold[0];
    if (!last || !first || !dims || unit <= 0 || last.t - first.t < BAR_HOLD_MS || barHold.length < 3) return false;
    const d = dims;
    return barHold.every(p => Math.hypot((p.x - last.x) * d.w, (p.y - last.y) * d.h) <= STEADY * unit);
  };
  const tick = (t: number) => {
    if (!Number.isFinite(t)) return;
    now = Math.max(now, t);
    if (poseBase && now - poseT > FRESH_MS) dropPose();
    if (barBase && now - barT > FRESH_MS) dropBar();
    if (pending && now > pending.deadline) { flag(pending.cycle); pending = null; }
  };
  const addRep = (c: Cycle, source: BenchSource) => {
    count++;
    reps.push({ rep: count, startMs: rel(c.start), bottomMs: rel(c.bottom), finishMs: rel(c.finish), source });
  };
  const complete = (from: "pose" | "bar", c: Cycle) => {
    if (pending && pending.from !== from && pending.cycle.start < c.finish && c.start < pending.cycle.finish
      && Math.abs(pending.cycle.bottom - c.bottom) <= MATCH_MS && Math.abs(pending.cycle.finish - c.finish) <= MATCH_MS) {
      const bar = from === "bar" ? c : pending.cycle, other = from === "bar" ? pending.cycle : c;
      pending = null;
      addRep({ start: Math.min(bar.start, other.start), bottom: bar.bottom, finish: Math.max(bar.finish, other.finish) }, "both");
      return;
    }
    if (pending) { flag(pending.cycle); pending = null; }
    const otherReliable = from === "pose" ? !!barBase && barSince <= c.start : !!poseBase && poseSince <= c.start;
    if (otherReliable) pending = { from, cycle: c, deadline: now + MATCH_MS };
    else addRep(c, from);
  };

  return {
    start(timestamp: number) {
      active = true; started = timestamp; now = timestamp; count = 0; reps = []; review = []; pending = null; dims = null; scale = 0;
      poseT = -1; lastPoseTs = -1; barT = -1; disarm();
    },
    advance(timestamp: number) { if (active) tick(timestamp); return snapshot(); },
    stop(timestamp = now) {
      if (!active) return;
      tick(timestamp);
      if (pending) { flag(pending.cycle); pending = null; }
      closeLost(now); active = false; disarm();
    },
    poseLost() { if (active) dropPose(); },
    snapshot,
    updatePose(frame: PoseFrame): BenchState {
      const t = frame.timestamp;
      if (!active || !Number.isFinite(t) || t <= lastPoseTs || t < started) return snapshot();
      if (lastPoseTs >= 0 && t - lastPoseTs > FRESH_MS) hold = [];
      lastPoseTs = t; tick(t);
      if (dims && (dims.w !== frame.width || dims.h !== frame.height)) { dropPose(); dropBar(); }
      dims = { w: frame.width, h: frame.height };
      if (!side) {
        const l = measure(frame, "left"), r = measure(frame, "right");
        side = l && (!r || l.confidence >= r.confidence) ? "left" : r ? "right" : null;
      }
      const m = side ? measure(frame, side) : null;
      if (!m) { dropPose(); return snapshot(); }
      poseT = t;
      if (!poseBase) {
        // Arm (or re-arm) only on a steady, straight, roughly vertical arm: the unracked top.
        if (!(m.angle >= ARM_ANGLE && m.shoulder.y - m.wrist.y >= 0.6 * m.arm)) { hold = []; return snapshot(); }
        const first = hold[0];
        if (first && dist(first, m.wrist) > STEADY * m.arm) hold = [];
        hold.push({ t, ...m.wrist });
        if (hold.length > 40) hold.splice(1, 1);
        const begin = hold[0];
        if (!begin || t - begin.t < HOLD_MS || hold.length < 4) return snapshot();
        const withBar = barFresh();
        if (withBar && !barSteady(m.arm)) return snapshot();
        scale = m.arm; poseBase = { ...m.wrist }; poseSince = t; poseCycle.reset(t); hold = [];
        const bar = barHold.at(-1);
        if (withBar && bar) { barBase = { x: bar.x, y: bar.y }; barSince = t; barCycle.reset(t); }
        armed = true; closeLost(t);
        return snapshot();
      }
      const drop = (m.wrist.y - poseBase.y) / scale, dx = Math.abs(m.wrist.x - poseBase.x) / scale;
      if (dx > (poseCycle.phase() === "top" ? SIDEWAYS_TOP : SIDEWAYS) || drop < -0.25) { disarm(); return snapshot(); }
      const done = poseCycle.feed(t, drop, m.angle >= STRAIGHT, m.angle <= BENT);
      if (done) complete("pose", done);
      return snapshot();
    },
    /** `sample` is the tapped point for this camera frame, or null when the lock ended. */
    updateBar(sample: BarSample | null, timestamp: number): BenchState {
      if (!active || !Number.isFinite(timestamp) || timestamp < started) return snapshot();
      tick(timestamp);
      if (!sample || ![sample.x, sample.y].every(Number.isFinite)) { dropBar(); return snapshot(); }
      if (timestamp <= barT) return snapshot();
      if (timestamp - barT > FRESH_MS) barHold = [];
      barT = timestamp;
      barHold.push({ t: timestamp, x: sample.x, y: sample.y });
      barHold = barHold.filter(p => timestamp - p.t <= 600);
      if (!dims || scale <= 0) return snapshot();
      if (!barBase) {
        // A bar tapped mid-set joins in only while the elbow signal sits at the top.
        if (poseBase && poseCycle.phase() === "top" && barSteady(scale)) { barBase = { x: sample.x, y: sample.y }; barSince = timestamp; barCycle.reset(timestamp); }
        return snapshot();
      }
      const drop = (sample.y - barBase.y) * dims.h / scale, dx = Math.abs(sample.x - barBase.x) * dims.w / scale;
      if (dx > (barCycle.phase() === "top" ? SIDEWAYS_TOP : SIDEWAYS) || drop < -0.25) { disarm(); return snapshot(); }
      const done = barCycle.feed(timestamp, drop, true, true);
      if (done) complete("bar", done);
      return snapshot();
    },
  };
}
