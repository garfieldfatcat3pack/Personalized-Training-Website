import type { NamedJoint, PoseFrame } from "./pose-tracking";

type Side = "left" | "right";
export type RepMarker = { rep: number; timestamp: number; elapsedMs: number };
export type PushUpState = { count: number; phase: "acquiring" | "top" | "descending" | "bottom" | "ascending"; markers: RepMarker[] };
const STABLE_MS = 150;
const MAX_GAP_MS = 500;
const distance = (a: NamedJoint, b: NamedJoint) => Math.hypot(a.x - b.x, a.y - b.y);
function elbowAngle(s: NamedJoint, e: NamedJoint, w: NamedJoint) {
  const a = distance(s, e), b = distance(w, e);
  if (a < 1 || b < 1) return 0;
  return Math.acos(Math.max(-1, Math.min(1, ((s.x - e.x) * (w.x - e.x) + (s.y - e.y) * (w.y - e.y)) / (a * b)))) * 180 / Math.PI;
}
function measure(frame: PoseFrame, side: Side) {
  const get = (part: string) => frame.joints.find(j => j.name === `${side}_${part}` && j.visible && j.visibility >= 0.5 && Number.isFinite(j.x) && Number.isFinite(j.y));
  const s = get("shoulder"), e = get("elbow"), w = get("wrist"), h = get("hip"), a = get("ankle");
  if (!s || !e || !w || !h || !a) return null;
  const size = distance(s, h) + distance(h, a);
  if (size < 20) return null;
  return { angle: elbowAngle(s, e, w), height: w.y - s.y, size, wrist: w, confidence: Math.min(s.visibility, e.visibility, w.visibility, h.visibility, a.visibility) };
}

/** Device-independent state machine: feed native-pixel joints and monotonic milliseconds only. */
export function createPushUpCounter() {
  let state: PushUpState = { count: 0, phase: "acquiring", markers: [] };
  let active = false, started = 0, last = -1, side: Side | null = null;
  let top: ReturnType<typeof measure> = null;
  let candidate = "", since = 0, samples = 0;
  const resetCycle = () => { state = { ...state, phase: "acquiring" }; top = null; side = null; candidate = ""; samples = 0; };
  const stable = (key: string, now: number) => {
    if (candidate !== key) { candidate = key; since = now; samples = 1; return false; }
    samples++;
    return samples >= 3 && now - since >= STABLE_MS;
  };
  const snapshot = (): PushUpState => ({ ...state, markers: [...state.markers] });
  return {
    start(timestamp: number) { active = true; started = timestamp; last = -1; state = { count: 0, phase: "acquiring", markers: [] }; resetCycle(); },
    stop() { active = false; resetCycle(); },
    lost() { if (active) resetCycle(); },
    snapshot,
    update(frame: PoseFrame): PushUpState {
      if (!active || frame.timestamp <= last || frame.timestamp < started) return snapshot();
      if (last >= 0 && frame.timestamp - last > MAX_GAP_MS) resetCycle();
      last = frame.timestamp;
      if (!side) {
        const l = measure(frame, "left"), r = measure(frame, "right");
        side = l && (!r || l.confidence >= r.confidence) ? "left" : r ? "right" : null;
      }
      const m = side ? measure(frame, side) : null;
      if (!m) { resetCycle(); return snapshot(); }
      if (top && (distance(m.wrist, top.wrist) / top.size > 0.06 || Math.abs(m.size / top.size - 1) > 0.3)) { resetCycle(); return snapshot(); }
      if (state.phase === "acquiring") {
        if (m.angle >= 160 && m.height / m.size > 0.08) {
          if (stable("top", frame.timestamp)) { top = m; state = { ...state, phase: "top" }; candidate = ""; }
        } else { candidate = ""; samples = 0; }
        return snapshot();
      }
      if (!top) return snapshot();
      const drop = (top.height - m.height) / top.size;
      const atTop = m.angle >= 160 && Math.abs(drop) <= 0.05;
      const descended = m.angle <= 145 && drop >= 0.04;
      const atBottom = m.angle <= 105 && drop >= 0.10;
      if (state.phase === "top") {
        if (descended) { if (stable("descent", frame.timestamp)) { state = { ...state, phase: "descending" }; candidate = ""; } }
        else candidate = "";
      } else if (state.phase === "descending") {
        if (atBottom) { if (stable("bottom", frame.timestamp)) { state = { ...state, phase: "bottom" }; candidate = ""; } }
        else if (atTop) { state = { ...state, phase: "top" }; candidate = ""; }
        else candidate = "";
      } else if (state.phase === "bottom") {
        if (m.angle >= 120 && drop <= 0.08) { if (stable("ascent", frame.timestamp)) { state = { ...state, phase: "ascending" }; candidate = ""; } }
        else candidate = "";
      } else if (state.phase === "ascending") {
        if (atTop) {
          if (stable("return", frame.timestamp)) {
            const count = state.count + 1;
            state = { count, phase: "top", markers: [...state.markers, { rep: count, timestamp: frame.timestamp, elapsedMs: frame.timestamp - started }] };
            top = m; candidate = "";
          }
        } else if (atBottom) { state = { ...state, phase: "bottom" }; candidate = ""; }
        else candidate = "";
      }
      return snapshot();
    },
  };
}
