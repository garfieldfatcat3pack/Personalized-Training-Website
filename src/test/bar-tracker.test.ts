import { describe, expect, it } from "vitest";
import { createBarTracker, createTrail, pointAt, tapToNormalized, trackedMs, trailGaps, workSize } from "@/lib/bar-tracker";

const W = 240, H = 180;
/** Fixed noisy background with a ringed "plate" at (cx, cy); `cover` paints a flat block over it. */
function scene(cx: number, cy: number, cover = false): Uint8Array {
  const g = new Uint8Array(W * H); let seed = 7;
  for (let i = 0; i < g.length; i++) { seed = (seed * 1103515245 + 12345) & 0x7fffffff; g[i] = 90 + (seed >> 16) % 30; }
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const r = Math.hypot(x - cx, y - cy);
    if (r <= 18) g[y * W + x] = cover ? 128 : r < 3 ? 240 : Math.floor(r / 4) % 2 ? 30 : 200;
  }
  return g;
}

describe("tap to track bar tracker", () => {
  it("follows the tapped plate across frames", () => {
    const t = createBarTracker();
    expect(t.lock(scene(60, 120), W, H, 60 / W, 120 / H)).toEqual({ ok: true });
    let r = t.track(scene(60, 120), W, H);
    for (let i = 1; i <= 20; i++) r = t.track(scene(60 + i * 2, 120 - i * 3), W, H);
    expect(r.status).toBe("tracking");
    if (r.status !== "tracking") return;
    expect(Math.abs(r.x * W - 100)).toBeLessThan(1.5);
    expect(Math.abs(r.y * H - 60)).toBeLessThan(1.5);
  });
  it("refuses a flat area and a tap at the frame edge", () => {
    const t = createBarTracker();
    expect(t.lock(new Uint8Array(W * H).fill(120), W, H, 0.5, 0.5)).toEqual({ ok: false, reason: "flat" });
    expect(t.lock(scene(60, 120), W, H, 0.01, 0.5)).toEqual({ ok: false, reason: "edge" });
    expect(t.locked()).toBe(false);
  });
  it("ends the lock when the plate is covered and needs a fresh tap", () => {
    const t = createBarTracker();
    t.lock(scene(120, 90), W, H, 0.5, 0.5);
    expect(t.track(scene(120, 90, true), W, H)).toEqual({ status: "lost", reason: "covered" });
    expect(t.locked()).toBe(false);
    expect(t.track(scene(120, 90), W, H).status).toBe("lost");
    expect(t.lock(scene(120, 90), W, H, 0.5, 0.5)).toEqual({ ok: true });
  });
  it("ends the lock when the plate leaves the frame", () => {
    const t = createBarTracker(); t.lock(scene(200, 90), W, H, 200 / W, 0.5);
    let r = t.track(scene(200, 90), W, H);
    for (let x = 205; x <= 270 && r.status === "tracking"; x += 5) r = t.track(scene(x, 90), W, H);
    expect(r.status).toBe("lost");
  });
  it("rejects competing equally good patches instead of drifting to a different target", () => {
    const t = createBarTracker();
    const g = new Uint8Array(W * H).fill(120);
    const patch = new Uint8Array(21 * 21);
    for (let i = 0; i < patch.length; i++) patch[i] = (i * 73 + i * i * 37) % 255;
    const paint = (out: Uint8Array, cx: number, cy: number) => {
      for (let y = 0; y < 21; y++) for (let x = 0; x < 21; x++) out[(cy - 10 + y) * W + cx - 10 + x] = patch[y * 21 + x] ?? 0;
    };
    paint(g, 120, 90);
    expect(t.lock(g, W, H, 0.5, 0.5)).toEqual({ ok: true });
    const double = new Uint8Array(W * H).fill(120);
    paint(double, 108, 78); paint(double, 132, 102);
    expect(t.track(double, W, H)).toEqual({ status: "lost", reason: "drift" });
  });
  it("ends the lock when the camera picture changes shape", () => {
    const t = createBarTracker(); t.lock(scene(120, 90), W, H, 0.5, 0.5);
    expect(t.track(new Uint8Array(H * W), H, W)).toEqual({ status: "lost", reason: "resized" });
  });
});

describe("tracked point trail", () => {
  it("stores timestamped normalized points and splits segments at lost tracking", () => {
    const trail = createTrail();
    trail.add({ t: 100, x: 0.2, y: 0.5 }); trail.add({ t: 200, x: 0.3, y: 1.4 }); trail.add({ t: 150, x: 0.9, y: 0.9 });
    trail.breakSegment();
    trail.add({ t: 900, x: 0.5, y: 0.5 }); trail.add({ t: 1000, x: 0.6, y: 0.5 });
    const segments = trail.snapshot();
    expect(segments).toEqual([[{ t: 100, x: 0.2, y: 0.5 }, { t: 200, x: 0.3, y: 1 }], [{ t: 900, x: 0.5, y: 0.5 }, { t: 1000, x: 0.6, y: 0.5 }]]);
    expect(trailGaps(segments, 3000)).toEqual([{ from: 200, to: 900 }, { from: 1000, to: 3000 }]);
    expect(trackedMs(segments)).toBe(200);
    expect(pointAt(segments, 150)).toEqual({ x: 0.25, y: 0.75 });
    expect(pointAt(segments, 500)).toBeNull();
  });
  it("breaks the trail across stale frames instead of drawing through the gap", () => {
    const trail = createTrail();
    trail.add({ t: 0, x: 0.2, y: 0.5 }); trail.add({ t: 100, x: 0.3, y: 0.5 });
    trail.add({ t: 2000, x: 0.6, y: 0.5 });
    expect(trail.snapshot()).toHaveLength(2);
    expect(pointAt(trail.snapshot(), 1000)).toBeNull();
  });
  it("reports the whole set as a gap when nothing was tracked", () => {
    expect(trailGaps([], 4000)).toEqual([{ from: 0, to: 4000 }]);
  });
});

describe("tap mapping", () => {
  const rect = { left: 10, top: 20, width: 400, height: 400 };
  it("maps a tap through letterboxing and mirroring to frame coordinates", () => {
    // 640x320 video letterboxed in a 400x400 box: picture is 400x200, offset 100 down.
    expect(tapToNormalized(110, 170, rect, 640, 320, false)).toEqual({ x: 0.25, y: 0.25 });
    expect(tapToNormalized(110, 170, rect, 640, 320, true)).toEqual({ x: 0.75, y: 0.25 });
    expect(tapToNormalized(110, 60, rect, 640, 320, false)).toBeNull();
  });
  it("downscales the working frame without changing its shape", () => {
    expect(workSize(1920, 1080)).toEqual({ width: 320, height: 180 });
    expect(workSize(200, 100)).toEqual({ width: 200, height: 100 });
  });
});
