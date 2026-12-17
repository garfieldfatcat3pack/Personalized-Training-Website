// Browser-safe pure helpers for "Tap to track bar": a local template tracker that follows
// the image patch around a tapped point. Positions are 2D image positions only, never
// physical distance or speed. Nothing here persists or sends frames or points anywhere.

export type TrackPoint = { t: number; x: number; y: number }; // t: ms since set start; x, y: 0..1 of the native frame
export type TrackedPath = { segments: TrackPoint[][]; durationMs: number; width: number; height: number };
export type LockFailure = "flat" | "edge";
export type LostReason = "covered" | "left" | "drift" | "resized";
export type BarLockState = "none" | "locked" | LockFailure | LostReason;

export const WORK_MAX = 320; // tracking runs on a downscaled grey frame
export const HALF = 10; // template is 21 x 21 working pixels
export const SEARCH = 16; // search radius per step, in working pixels
export const MIN_STD = 8; // grey levels; flatter patches cannot be followed reliably
export const MIN_SCORE = 0.6; // match against the slowly updated template
export const MIN_ANCHOR = 0.3; // match against the originally tapped patch (drift guard)
export const MAX_POINTS = 20_000;
const SIDE = HALF * 2 + 1;
const COUNT = SIDE * SIDE;

export function workSize(width: number, height: number): { width: number; height: number } {
  const scale = Math.min(1, WORK_MAX / Math.max(width, height, 1));
  return { width: Math.max(1, Math.round(width * scale)), height: Math.max(1, Math.round(height * scale)) };
}

export function toGray(rgba: ArrayLike<number>, out: Uint8Array): Uint8Array {
  for (let i = 0, p = 0; i < out.length; i++, p += 4) out[i] = ((rgba[p] ?? 0) * 77 + (rgba[p + 1] ?? 0) * 150 + (rgba[p + 2] ?? 0) * 29) >> 8;
  return out;
}

/** Maps a tap on a letterboxed (object-fit: contain), optionally mirrored element to 0..1 frame coordinates. */
export function tapToNormalized(clientX: number, clientY: number, rect: { left: number; top: number; width: number; height: number }, videoWidth: number, videoHeight: number, mirrored: boolean): { x: number; y: number } | null {
  if (!videoWidth || !videoHeight || !rect.width || !rect.height) return null;
  const scale = Math.min(rect.width / videoWidth, rect.height / videoHeight);
  const w = videoWidth * scale, h = videoHeight * scale;
  const x = (clientX - rect.left - (rect.width - w) / 2) / w;
  const y = (clientY - rect.top - (rect.height - h) / 2) / h;
  if (x < 0 || x > 1 || y < 0 || y > 1) return null;
  return { x: mirrored ? 1 - x : x, y };
}

type Template = { dev: Float32Array; raw: Float32Array; norm: number };
function makeTemplate(raw: Float32Array): Template {
  let sum = 0;
  for (let i = 0; i < COUNT; i++) sum += raw[i] ?? 0;
  const mean = sum / COUNT; const dev = new Float32Array(COUNT); let sq = 0;
  for (let i = 0; i < COUNT; i++) { const d = (raw[i] ?? 0) - mean; dev[i] = d; sq += d * d; }
  return { dev, raw, norm: Math.sqrt(sq) };
}
function readPatch(gray: Uint8Array, w: number, cx: number, cy: number): Float32Array {
  const out = new Float32Array(COUNT); let i = 0;
  for (let y = cy - HALF; y <= cy + HALF; y++) for (let x = cx - HALF; x <= cx + HALF; x++) out[i++] = gray[y * w + x] ?? 0;
  return out;
}
/** Zero-mean normalized cross-correlation of the template with the frame patch centred on (cx, cy). */
function match(gray: Uint8Array, w: number, cx: number, cy: number, tpl: Template): number {
  let sum = 0, sq = 0, cross = 0, i = 0;
  for (let y = cy - HALF; y <= cy + HALF; y++) {
    let p = y * w + cx - HALF;
    for (let x = 0; x < SIDE; x++, p++, i++) { const v = gray[p] ?? 0; sum += v; sq += v * v; cross += v * (tpl.dev[i] ?? 0); }
  }
  const variance = sq - (sum * sum) / COUNT;
  if (variance < COUNT || tpl.norm < 1e-6) return 0;
  return cross / (Math.sqrt(variance) * tpl.norm);
}

export type TrackResult = { status: "tracking"; x: number; y: number; score: number } | { status: "lost"; reason: LostReason };

export function createBarTracker() {
  let anchor: Template | null = null; let tpl: Template | null = null;
  let W = 0, H = 0, cx = 0, cy = 0, vx = 0, vy = 0;
  const inside = (x: number, y: number, w: number, h: number) => x >= HALF && y >= HALF && x < w - HALF && y < h - HALF;
  const unlock = () => { anchor = null; tpl = null; vx = 0; vy = 0; };
  return {
    locked: () => !!tpl,
    unlock,
    /** Locks onto the patch around a tapped point (x, y in 0..1). Rejects flat areas and frame edges. */
    lock(gray: Uint8Array, w: number, h: number, x: number, y: number): { ok: true } | { ok: false; reason: LockFailure } {
      unlock();
      if (![x, y, w, h].every(Number.isFinite) || gray.length !== w * h) return { ok: false, reason: "edge" };
      const px = Math.round(x * w), py = Math.round(y * h);
      if (!inside(px, py, w, h)) return { ok: false, reason: "edge" };
      const made = makeTemplate(readPatch(gray, w, px, py));
      if (made.norm / Math.sqrt(COUNT) < MIN_STD) return { ok: false, reason: "flat" };
      anchor = made; tpl = makeTemplate(made.raw.slice()); W = w; H = h; cx = px; cy = py;
      return { ok: true };
    },
    /** Finds the tapped patch in the next frame; any failed quality check ends the lock. */
    track(gray: Uint8Array, w: number, h: number): TrackResult {
      if (!tpl || !anchor) return { status: "lost", reason: "covered" };
      const lost = (reason: LostReason): TrackResult => { unlock(); return { status: "lost", reason }; };
      if (w !== W || h !== H) return lost("resized");
      const px = Math.round(cx + vx), py = Math.round(cy + vy);
      let best = -2, bx = px, by = py;
      const candidates: { x: number; y: number; score: number }[] = [];
      for (let dy = -SEARCH; dy <= SEARCH; dy += 2) for (let dx = -SEARCH; dx <= SEARCH; dx += 2) {
        const x = px + dx, y = py + dy;
        if (!inside(x, y, w, h)) continue;
        const s = match(gray, w, x, y, tpl);
        candidates.push({ x, y, score: s });
        if (s > best) { best = s; bx = x; by = y; }
      }
      if (best === -2) return lost("left");
      const currentTemplate = tpl;
      const at = (x: number, y: number) => inside(x, y, w, h) ? match(gray, w, x, y, currentTemplate) : -2;
      for (let pass = 0; pass < 2; pass++) {
        let moved = false; const ox = bx, oy = by;
        for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
          const s = at(ox + dx, oy + dy);
          if (s > best) { best = s; bx = ox + dx; by = oy + dy; moved = true; }
        }
        if (!moved) break;
      }
      if (best < MIN_SCORE) return lost(bx <= HALF + 1 || by <= HALF + 1 || bx >= w - HALF - 2 || by >= h - HALF - 2 ? "left" : "covered");
      if (bx <= HALF || by <= HALF || bx >= w - HALF - 1 || by >= h - HALF - 1) return lost("left");
      if (candidates.some(c => Math.hypot(c.x - bx, c.y - by) > HALF && c.score >= Math.max(MIN_SCORE, best - 0.08))) return lost("drift");
      if (match(gray, w, bx, by, anchor) < MIN_ANCHOR) return lost("drift");
      const sub = (a: number, c: number, b: number) => { const d = a - 2 * c + b; return a > -2 && b > -2 && d < -1e-6 ? Math.max(-0.5, Math.min(0.5, (a - b) / (2 * d))) : 0; };
      const fx = bx + sub(at(bx - 1, by), best, at(bx + 1, by)), fy = by + sub(at(bx, by - 1), best, at(bx, by + 1));
      vx = Math.max(-SEARCH, Math.min(SEARCH, fx - cx)); vy = Math.max(-SEARCH, Math.min(SEARCH, fy - cy));
      cx = fx; cy = fy;
      if (best >= 0.75) {
        const now = readPatch(gray, w, bx, by); const raw = tpl.raw;
        for (let i = 0; i < COUNT; i++) raw[i] = (raw[i] ?? 0) * 0.9 + (now[i] ?? 0) * 0.1;
        tpl = makeTemplate(raw);
      }
      return { status: "tracking", x: Math.min(1, Math.max(0, fx / w)), y: Math.min(1, Math.max(0, fy / h)), score: best };
    },
  };
}
export type BarTracker = ReturnType<typeof createBarTracker>;

/** In-memory timestamped points for one set, split into segments wherever tracking was lost. */
export function createTrail() {
  let segments: TrackPoint[][] = []; let open: TrackPoint[] | null = null; let total = 0; let lastT = -1;
  return {
    reset() { segments = []; open = null; total = 0; lastT = -1; },
    add(p: TrackPoint) {
      if (total >= MAX_POINTS || ![p.t, p.x, p.y].every(Number.isFinite) || p.t < 0) return;
      if (p.t <= lastT) return;
      if (p.t - lastT > 500) open = null;
      lastT = p.t;
      if (!open) { open = []; segments.push(open); }
      open.push({ t: p.t, x: Math.min(1, Math.max(0, p.x)), y: Math.min(1, Math.max(0, p.y)) }); total++;
    },
    breakSegment() { open = null; },
    /** Points of the segment still being tracked that are newer than `sinceMs` (for the fading live trail). */
    recent(sinceMs: number): TrackPoint[] { return open ? open.filter(p => p.t >= sinceMs) : []; },
    snapshot(): TrackPoint[][] { return segments.filter(s => s.length).map(s => s.map(p => ({ ...p }))); },
  };
}
export type Trail = ReturnType<typeof createTrail>;

const EDGE_GAP_MS = 500;
/** Untracked stretches: before the first point, between segments, and after the last point. */
export function trailGaps(segments: TrackPoint[][], durationMs: number): { from: number; to: number }[] {
  const real = segments.filter(s => s.length);
  if (!real.length) return durationMs > 0 ? [{ from: 0, to: durationMs }] : [];
  const gaps: { from: number; to: number }[] = [];
  const first = real[0]?.[0]?.t ?? 0;
  if (first > EDGE_GAP_MS) gaps.push({ from: 0, to: first });
  for (let i = 1; i < real.length; i++) {
    const from = real[i - 1]?.at(-1)?.t, to = real[i]?.[0]?.t;
    if (from !== undefined && to !== undefined) gaps.push({ from, to });
  }
  const last = real.at(-1)?.at(-1)?.t ?? 0;
  if (durationMs - last > EDGE_GAP_MS) gaps.push({ from: last, to: durationMs });
  return gaps;
}
export function trackedMs(segments: TrackPoint[][]): number {
  return segments.reduce((sum, s) => sum + ((s.at(-1)?.t ?? 0) - (s[0]?.t ?? 0)), 0);
}
/** Position at time t, interpolated inside a segment; null while t falls in a gap. */
export function pointAt(segments: TrackPoint[][], t: number): { x: number; y: number } | null {
  for (const s of segments) {
    const first = s[0], last = s.at(-1);
    if (!first || !last || t < first.t || t > last.t) continue;
    for (let i = 1; i < s.length; i++) {
      const a = s[i - 1], b = s[i];
      if (!a || !b) continue;
      if (t <= b.t) { const k = b.t === a.t ? 0 : (t - a.t) / (b.t - a.t); return { x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k }; }
    }
    return { x: first.x, y: first.y };
  }
  return null;
}
export const formatSeconds = (ms: number) => `${(Math.max(0, ms) / 1000).toFixed(1)} s`;

export const BAR_STATE_TEXT: Record<BarLockState, string> = {
  none: "Tap the center of the near plate, or the end of the bar sleeve, in the picture.",
  locked: "Locked on the tapped point.",
  flat: "Not enough visible detail there to follow. Tap a spot with a clear edge or marking, such as the end of the sleeve.",
  edge: "That is too close to the edge of the picture. Bring the plate well inside the frame, then tap again.",
  covered: "Tracking stopped: the tapped point was covered or changed. Tap it again for a fresh trail.",
  left: "Tracking stopped: the tapped point left the picture. Tap it again when it is back in view.",
  drift: "Tracking stopped because it drifted off the tapped point. Tap it again for a fresh trail.",
  resized: "The camera picture changed shape. Tap the plate again.",
};
