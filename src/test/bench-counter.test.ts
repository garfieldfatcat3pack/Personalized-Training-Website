import { describe, expect, it } from "vitest";
import { createBenchCounter } from "../lib/bench-counter";
import { benchFrame, benchSim } from "./bench-frames";

const both = { bar: true } as const;
describe("barbell bench-press counter", () => {
  it("counts nothing before the set starts or after it ends", () => {
    const c = createBenchCounter(); const s = benchSim(c);
    s.hold(0, 700); s.rep(); expect(c.snapshot().count).toBe(0);
    c.start(s.now()); s.hold(0, 700); s.rep(); expect(c.snapshot().count).toBe(1);
    c.stop(); s.hold(0, 700); s.rep(); expect(c.snapshot().count).toBe(1);
  });
  it("arms only after a steady straight-arm top", () => {
    const c = createBenchCounter(); const s = benchSim(c); c.start(s.now());
    s.hold(0, 240); expect(c.snapshot().phase).toBe("acquiring");
    s.hold(0, 400); expect(c.snapshot().phase).toBe("top");
  });
  it("a set that begins mid-descent adds zero until a top is held", () => {
    const c = createBenchCounter(); const s = benchSim(c); c.start(s.now());
    s.move(0.2, 0.45, 400); s.move(0.45, 0, 600); s.hold(0, 180);
    expect(c.snapshot().count).toBe(0);
  });
  it("adds one rep on the completed return, with start, bottom and finish times, using both signals", () => {
    const c = createBenchCounter(); const s = benchSim(c, 5000); c.start(5000);
    s.hold(0, 700, both); const armedAt = s.now() - 5000;
    s.move(0, 0.45, 600, both); expect(c.snapshot().count).toBe(0);
    s.move(0.45, 0.2, 300, both); expect(c.snapshot().count).toBe(0);
    s.move(0.2, 0, 300, both); s.hold(0, 360, both);
    const st = c.snapshot(); expect(st.count).toBe(1); expect(st.signals).toBe("both");
    const r = st.reps[0]!; expect(r.source).toBe("both");
    expect(r.startMs).toBeGreaterThanOrEqual(armedAt); expect(r.bottomMs).toBeGreaterThan(r.startMs); expect(r.finishMs).toBeGreaterThan(r.bottomMs);
    expect(r.bottomMs - armedAt).toBeGreaterThan(500); expect(r.bottomMs - armedAt).toBeLessThan(700);
    expect(st.review).toEqual([]);
  });
  it("labels a rep Body tracking when only the pose signal supports it", () => {
    const c = createBenchCounter(); const s = benchSim(c); c.start(s.now());
    s.hold(0, 700); s.rep();
    expect(c.snapshot().reps.map(r => r.source)).toEqual(["pose"]); expect(c.snapshot().signals).toBe("pose");
  });
  it("excludes the unrack and the rerack", () => {
    const c = createBenchCounter(); const s = benchSim(c); c.start(s.now());
    s.move(0.1, 0.1, 300, { ...both, dx: -0.5 });
    for (let i = 1; i <= 10; i++) s.step(0.1 - i * 0.01, { ...both, dx: -0.5 + i * 0.05 });
    expect(c.snapshot().phase).toBe("acquiring");
    s.hold(0, 700, both); expect(c.snapshot().phase).toBe("top"); s.rep(both); expect(c.snapshot().count).toBe(1);
    for (let i = 1; i <= 10; i++) s.step(i * 0.015, { ...both, dx: -i * 0.05 });
    s.hold(0.15, 600, { ...both, dx: -0.5 });
    const st = c.snapshot(); expect(st.count).toBe(1); expect(st.phase).toBe("acquiring"); expect(st.review).toEqual([]);
  });
  it("half reps add zero and are not marked for review", () => {
    const c = createBenchCounter(); const s = benchSim(c); c.start(s.now());
    s.hold(0, 700, both); s.rep(both, 0.2); s.rep(both, 0.22);
    expect(c.snapshot().count).toBe(0); expect(c.snapshot().review).toEqual([]); expect(c.snapshot().phase).toBe("top");
  });
  it("a paused bottom with repeated and jittering frames adds one rep only on the return", () => {
    const c = createBenchCounter(); const s = benchSim(c); c.start(s.now());
    s.hold(0, 700, both); s.move(0, 0.45, 600, both);
    for (let i = 0; i < 40; i++) s.step(0.45 + (i % 2 ? 0.02 : -0.02), both);
    expect(c.snapshot().count).toBe(0);
    s.move(0.45, 0, 600, both); s.hold(0, 360, both);
    expect(c.snapshot().count).toBe(1);
  });
  it("a sink back down during the press still counts once", () => {
    const c = createBenchCounter(); const s = benchSim(c); c.start(s.now());
    s.hold(0, 700); s.move(0, 0.45, 600); s.move(0.45, 0.25, 360); s.move(0.25, 0.45, 300); s.move(0.45, 0, 600); s.hold(0, 360);
    expect(c.snapshot().count).toBe(1);
  });
  it("marks the stretch for review when reliable signals conflict, and adds no rep", () => {
    const c = createBenchCounter(); const s = benchSim(c, 0); c.start(0);
    s.hold(0, 700, both); s.rep({ bar: 0 }); s.hold(0, 1000, { bar: 0 });
    const st = c.snapshot(); expect(st.count).toBe(0); expect(st.review).toHaveLength(1);
    expect(st.review[0]!.reason).toBe("conflict"); expect(st.review[0]!.toMs).toBeGreaterThan(st.review[0]!.fromMs);
    s.rep(both); expect(c.snapshot().count).toBe(1);
  });
  it("marks a conflict when the bar shows a rep the elbow signal did not", () => {
    const c = createBenchCounter(); const s = benchSim(c, 0); c.start(0);
    s.hold(0, 700, both);
    for (const [a, b] of [[0, 0.45], [0.45, 0]] as const) for (let i = 1; i <= 10; i++) s.step(0, { bar: a + (b - a) * i / 10 });
    s.hold(0, 1300, both);
    expect(c.snapshot().count).toBe(0); expect(c.snapshot().review.map(r => r.reason)).toEqual(["conflict"]);
  });
  it("marks a stretch for review when both signals are lost, discards the cycle and needs a new top", () => {
    const c = createBenchCounter(); const s = benchSim(c, 0); c.start(0);
    s.hold(0, 700, both); s.move(0, 0.4, 480, both);
    c.poseLost(); c.updateBar(null, s.now()); const lostAt = s.now();
    expect(c.snapshot().phase).toBe("acquiring");
    s.wait(900); s.move(0.4, 0, 480, both); expect(c.snapshot().count).toBe(0);
    s.hold(0, 700, both);
    const st = c.snapshot(); expect(st.count).toBe(0); expect(st.review).toHaveLength(1);
    expect(st.review[0]).toMatchObject({ reason: "lost", fromMs: lostAt });
    s.rep(both); expect(c.snapshot().count).toBe(1);
  });
  it("keeps counting on body tracking after the bar lock ends", () => {
    const c = createBenchCounter(); const s = benchSim(c); c.start(s.now());
    s.hold(0, 700, both); s.rep(both); c.updateBar(null, s.now()); s.rep();
    const st = c.snapshot(); expect(st.reps.map(r => r.source)).toEqual(["both", "pose"]); expect(st.review).toEqual([]);
  });
  it("a bar tapped mid-set joins from the next top", () => {
    const c = createBenchCounter(); const s = benchSim(c); c.start(s.now());
    s.hold(0, 700); s.rep(); s.hold(0, 480, both); s.rep(both);
    expect(c.snapshot().reps.map(r => r.source)).toEqual(["pose", "both"]);
  });
  it("continues on the tapped bar point when the pose signal drops out", () => {
    const c = createBenchCounter(); const s = benchSim(c); c.start(s.now());
    s.hold(0, 700, both); s.rep({ pose: false, bar: true });
    const st = c.snapshot(); expect(st.reps.map(r => r.source)).toEqual(["bar"]); expect(st.review).toEqual([]);
  });
  it("a hidden near elbow discards the incomplete pose cycle", () => {
    const c = createBenchCounter(); const s = benchSim(c, 0); c.start(0);
    s.hold(0, 700); s.move(0, 0.4, 480);
    c.updatePose(benchFrame(s.now() + 60, 0.42, 0, ["left_elbow"]));
    expect(c.snapshot().phase).toBe("acquiring");
    c.stop(); expect(c.snapshot().review.map(r => r.reason)).toEqual(["lost"]);
  });
  it("a stalled frame gap discards the cycle", () => {
    const c = createBenchCounter(); const s = benchSim(c); c.start(s.now());
    s.hold(0, 700); s.move(0, 0.45, 600); s.wait(1500); s.move(0.45, 0, 600); s.hold(0, 300);
    expect(c.snapshot().count).toBe(0);
  });
  it("jitter cannot leave the top without a stability window", () => {
    const c = createBenchCounter(); const s = benchSim(c); c.start(s.now());
    s.hold(0, 700); s.step(0.14); s.step(0); s.step(0.14); s.step(0);
    expect(c.snapshot().phase).toBe("top"); expect(c.snapshot().count).toBe(0);
  });
});

it("rotation discards an incomplete cycle and marks total loss instead of mixing dimensions", () => {
  const c = createBenchCounter(); const s = benchSim(c, 0); c.start(0);
  s.hold(0, 700, { bar: true }); s.move(0, .45, 600, { bar: true });
  const frame = benchFrame(s.now() + 60, .45); frame.width = 480; frame.height = 640;
  c.updatePose(frame); expect(c.snapshot().phase).toBe("acquiring");
  c.stop(); expect(c.snapshot().count).toBe(0); expect(c.snapshot().review.map(r => r.reason)).toEqual(["lost"]);
});
it("repeated timestamps, invalid timestamps and prolonged top holds cannot add reps", () => {
  const c = createBenchCounter(); const s = benchSim(c, 0); c.start(0);
  s.hold(0, 700); s.rep(); const frame = benchFrame(s.now(), .45);
  for (let i=0; i<50; i++) c.updatePose(frame);
  c.updatePose(benchFrame(NaN, .45)); c.updateBar({ x: .4, y: .5 }, NaN);
  s.hold(0, 2000); expect(c.snapshot().count).toBe(1);
});
it("a right-side near arm counts with the same rules", () => {
  const c = createBenchCounter(); c.start(0);
  let t=0;
  const send = (d: number, n: number) => { for(let i=0;i<n;i++) { t+=60; const f=benchFrame(t,d); f.joints.forEach(j => { j.name = j.name.replace("left", "right") as typeof j.name; }); c.updatePose(f); } };
  send(0,12); send(.2,4); send(.45,5); send(.2,4); send(0,6);
  expect(c.snapshot().count).toBe(1);
});
