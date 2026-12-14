import { describe, expect, it } from "vitest";
import { createPushUpCounter } from "../lib/push-up-counter";
import type { PoseFrame } from "../lib/pose-tracking";
// Geometry: shoulder and wrist separated vertically, elbow chosen for the requested angle.
export function pushUpFrame(t: number, angle = 170, height = 160): PoseFrame {
  const elbowX = height / 2 / Math.tan(angle * Math.PI / 360);
  return { timestamp: t, width: 640, height: 480, joints: [
    { name: "left_shoulder", x: 100, y: 350 - height, visibility: .95, visible: true },
    { name: "left_elbow", x: 100 + elbowX, y: 350 - height / 2, visibility: .95, visible: true },
    { name: "left_wrist", x: 100, y: 350, visibility: .95, visible: true },
    { name: "left_hip", x: 280, y: 250, visibility: .95, visible: true },
    { name: "left_ankle", x: 500, y: 350, visibility: .95, visible: true },
  ] };
}
function sequence(counter: ReturnType<typeof createPushUpCounter>, from: number, angle: number, height: number) {
  for (const dt of [0, 80, 160, 240]) counter.update(pushUpFrame(from + dt, angle, height));
}
function rep(c: ReturnType<typeof createPushUpCounter>, t = 0) {
  sequence(c, t, 170, 160); sequence(c, t + 320, 135, 130); sequence(c, t + 640, 90, 95); sequence(c, t + 960, 135, 130); sequence(c, t + 1280, 170, 160);
}
describe("standard push-up counter", () => {
  it("counts only during an active set and records a timestamped marker", () => {
    const c = createPushUpCounter(); rep(c); expect(c.snapshot().count).toBe(0);
    c.start(2000); rep(c, 2000); expect(c.snapshot().count).toBe(1); expect(c.snapshot().markers[0]).toEqual({ rep: 1, timestamp: 3440, elapsedMs: 1440 });
    c.stop(); rep(c, 4000); expect(c.snapshot().count).toBe(1);
  });
  it("requires a clearly visible top before the first descent", () => {
    const c = createPushUpCounter(); c.start(0); sequence(c, 0, 90, 95); sequence(c, 320, 135, 130); sequence(c, 640, 170, 160); expect(c.snapshot().count).toBe(0);
  });
  it("a bottom pause adds zero until the return to top", () => {
    const c = createPushUpCounter(); c.start(0); sequence(c, 0, 170, 160); sequence(c, 320, 135, 130); sequence(c, 640, 90, 95);
    sequence(c, 960, 90, 95); sequence(c, 1280, 90, 95); expect(c.snapshot().count).toBe(0);
    sequence(c, 1600, 135, 130); sequence(c, 1920, 170, 160); expect(c.snapshot().count).toBe(1);
  });
  it("small pulses add zero", () => {
    const c = createPushUpCounter(); c.start(0); sequence(c, 0, 170, 160); sequence(c, 320, 135, 130); sequence(c, 640, 120, 125); sequence(c, 960, 170, 160); expect(c.snapshot().count).toBe(0);
  });
  it("knee motion alone adds zero", () => {
    const c = createPushUpCounter(); c.start(0);
    for (let t = 0; t < 2000; t += 80) { const f = pushUpFrame(t); f.joints.push({ name: "left_knee", x: 400, y: t % 160 ? 240 : 350, visibility: .95, visible: true }); c.update(f); }
    expect(c.snapshot().count).toBe(0);
  });
  it("lost tracking discards an incomplete cycle and requires a new top", () => {
    const c = createPushUpCounter(); c.start(0); sequence(c, 0, 170, 160); sequence(c, 320, 135, 130); sequence(c, 640, 90, 95); c.lost();
    sequence(c, 960, 135, 130); sequence(c, 1280, 170, 160); expect(c.snapshot().count).toBe(0); rep(c, 1600); expect(c.snapshot().count).toBe(1);
  });
  it("a hidden near ankle discards the cycle", () => {
    const c = createPushUpCounter(); c.start(0); sequence(c, 0, 170, 160); const f = pushUpFrame(320, 135, 130); f.joints = f.joints.filter(j => j.name !== "left_ankle"); c.update(f); expect(c.snapshot().phase).toBe("acquiring");
  });
  it("jitter cannot cross a phase without a stability window", () => {
    const c = createPushUpCounter(); c.start(0); sequence(c, 0, 170, 160); c.update(pushUpFrame(320, 135, 130)); c.update(pushUpFrame(400, 170, 160)); expect(c.snapshot().phase).toBe("top"); expect(c.snapshot().count).toBe(0);
  });
  it("angle-only motion without shoulder displacement counts zero", () => {
    const c = createPushUpCounter(); c.start(0); sequence(c, 0, 170, 160); sequence(c, 320, 135, 160); sequence(c, 640, 90, 160); sequence(c, 960, 135, 160); sequence(c, 1280, 170, 160); expect(c.snapshot().count).toBe(0);
  });
  it("a stalled frame gap discards the cycle", () => {
    const c = createPushUpCounter(); c.start(0); sequence(c, 0, 170, 160); sequence(c, 320, 135, 130); sequence(c, 640, 90, 95); sequence(c, 2000, 135, 130); sequence(c, 2400, 170, 160); expect(c.snapshot().count).toBe(0);
  });
  it("counts once per full cycle with a prolonged top", () => {
    const c = createPushUpCounter(); c.start(0); rep(c); sequence(c, 1600, 170, 160);
    expect(c.snapshot().count).toBe(1); rep(c, 1920); expect(c.snapshot().count).toBe(2);
  });
  it("a small bottom pulse does not count", () => {
    const c = createPushUpCounter(); c.start(0); sequence(c, 0, 170, 160); sequence(c, 320, 135, 130); sequence(c, 640, 90, 95);
    sequence(c, 960, 112, 108); sequence(c, 1280, 90, 95); expect(c.snapshot().count).toBe(0);
  });
  it("supports a visible right side and native-pixel horizontal mirroring", () => {
    const c = createPushUpCounter(); c.start(0);
    for (const [i, pair] of [[170,160],[135,130],[90,95],[135,130],[170,160]].entries()) {
      const [angle = 170, height = 160] = pair;
      for (const dt of [0,80,160,240]) {
        const f = pushUpFrame(i * 320 + dt, angle, height);
        f.joints = f.joints.map(j => ({ ...j, x: 640 - j.x, name: j.name.replace("left_", "right_") as typeof j.name })); c.update(f);
      }
    }
    expect(c.snapshot().count).toBe(1);
  });
});
