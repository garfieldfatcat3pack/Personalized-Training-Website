import type { PoseFrame } from "../lib/pose-tracking";
import type { createBenchCounter } from "../lib/bench-counter";

const L = 200, SX = 300, SY = 300, SEG = L / 2;
/** Side view: shoulder fixed, wrist `drop` arm-lengths below the lockout and `dx` arm-lengths sideways. */
export function benchFrame(t: number, drop: number, dx = 0, hide: string[] = []): PoseFrame {
  const wx = SX + dx * L, wy = SY - L + drop * L;
  const D = Math.max(1, Math.hypot(wx - SX, wy - SY));
  const h = Math.sqrt(Math.max(0, SEG * SEG - Math.min(D / 2, SEG) ** 2));
  const ux = (wx - SX) / D, uy = (wy - SY) / D;
  const joint = (name: "left_shoulder" | "left_elbow" | "left_wrist", x: number, y: number) => ({ name, x, y, visibility: hide.includes(name) ? 0.1 : 0.95, visible: !hide.includes(name) });
  return { timestamp: t, width: 640, height: 480, joints: [
    joint("left_shoulder", SX, SY), joint("left_elbow", (SX + wx) / 2 - uy * h, (SY + wy) / 2 + ux * h), joint("left_wrist", wx, wy),
  ] };
}
export const barSample = (drop: number, dx = 0) => ({ x: (SX + dx * L) / 640, y: (SY - L + drop * L) / 480 });

type Opts = { pose?: boolean; bar?: boolean | number; dx?: number };
/** Feeds both signals every 60 ms. `bar: true` follows the wrist; a number pins the bar at that drop. */
export function benchSim(c: ReturnType<typeof createBenchCounter>, t0 = 1000) {
  let t = t0;
  const api = {
    now: () => t,
    wait(ms: number) { t += ms; },
    step(drop: number, o: Opts = {}) {
      t += 60;
      if (o.pose !== false) c.updatePose(benchFrame(t, drop, o.dx));
      if (o.bar !== undefined && o.bar !== false) c.updateBar(barSample(typeof o.bar === "number" ? o.bar : drop, o.dx), t);
    },
    hold(drop: number, ms: number, o: Opts = {}) { for (let i = 0; i < ms / 60; i++) api.step(drop, o); },
    move(a: number, b: number, ms: number, o: Opts = {}) { const n = Math.round(ms / 60); for (let i = 1; i <= n; i++) api.step(a + (b - a) * i / n, o); },
    rep(o: Opts = {}, depth = 0.45) { api.move(0, depth, 600, o); api.move(depth, 0, 600, o); api.hold(0, 360, o); },
  };
  return api;
}
