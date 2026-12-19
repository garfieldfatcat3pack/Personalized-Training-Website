import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { RecordCamera } from "../components/record-camera";
import type { PoseFeed } from "../lib/pose-tracking";
import type { BarSample } from "../lib/bench-counter";
import type { Trail } from "../lib/bar-tracker";
import { barSample, benchFrame } from "./bench-frames";

let feed: PoseFeed | undefined;
let equipment: { onSample: (p: BarSample | null, t: number) => void; trail: Trail; recordStart: () => number | null } | undefined;
vi.mock("../components/pose-overlay", () => ({ PoseOverlay: ({ feed: f }: { feed: PoseFeed }) => { feed = f; return null; } }));
vi.mock("../components/bar-track-overlay", () => ({ BarTrackOverlay: (p: NonNullable<typeof equipment>) => { equipment = p; return null; } }));
class Recorder {
  static isTypeSupported() { return true; }
  mimeType = "video/webm"; state = "inactive";
  ondataavailable: ((e: { data: Blob }) => void) | null = null;
  onstop: (() => void) | null = null;
  start() { this.state = "recording"; }
  stop() { this.state = "inactive"; this.ondataavailable?.({ data: new Blob(["local clip"]) }); this.onstop?.(); }
}
function setup() {
  vi.useFakeTimers(); vi.stubGlobal("MediaRecorder", Recorder);
  Object.defineProperty(window, "isSecureContext", { configurable: true, value: true });
  const stop = vi.fn();
  Object.defineProperty(navigator, "mediaDevices", { configurable: true, value: { getUserMedia: vi.fn().mockResolvedValue({ getTracks: () => [{ stop }], getVideoTracks: () => [{ addEventListener: vi.fn() }] }) } });
  vi.spyOn(HTMLMediaElement.prototype, "play").mockResolvedValue();
  Object.defineProperty(URL, "createObjectURL", { configurable: true, value: vi.fn(() => "blob:local") });
  Object.defineProperty(URL, "revokeObjectURL", { configurable: true, value: vi.fn() });
  return stop;
}
async function start(bar = false) {
  await act(async () => { fireEvent.click(screen.getByRole("button", { name: "Enable camera" })); });
  fireEvent.click(screen.getByRole("button", { name: "Enable body tracking" }));
  if (bar) fireEvent.click(screen.getByRole("button", { name: "Tap to track bar" }));
  fireEvent.change(screen.getByLabelText("Countdown before recording"), { target: { value: "3" } });
  fireEvent.click(screen.getByRole("button", { name: "Start set" }));
  await act(async () => { vi.advanceTimersByTime(3200); });
}
function signals(withBar = false) {
  let t = performance.now() + 1;
  const step = (drop: number, barDrop = drop) => {
    t += 60; feed?.push(benchFrame(t, drop));
    if (withBar) {
      const p = barSample(barDrop); equipment?.onSample(p, t);
      const startTime = equipment?.recordStart(); if (startTime != null) equipment?.trail.add({ t: t - startTime, ...p });
    }
  };
  const hold = (drop: number, n: number, barDrop = drop) => { for (let i = 0; i < n; i++) step(drop, barDrop); };
  return {
    hold,
    rep(conflict = false) { for (const [a, b] of [[0, .45], [.45, 0]] as const) for (let i = 1; i <= 10; i++) { const d = a + (b - a) * i / 10; step(d, conflict ? 0 : d); } hold(0, 6); },
  };
}
afterEach(() => { cleanup(); vi.useRealTimers(); vi.restoreAllMocks(); vi.unstubAllGlobals(); feed = undefined; equipment = undefined; });
it("shows Body tracking, rep times and corrections for an assigned custom paused bench", async () => {
  const stop = setup();
  render(<RecordCamera exerciseName="Custom paused bench" profile="bench" barbell />);
  expect(screen.getByText(/Keep the near plate, shoulder, elbow and wrist visible/)).toBeInTheDocument();
  await start();
  act(() => { const s = signals(); s.hold(0, 12); s.rep(); });
  expect(screen.getByText("estimated reps").parentElement?.textContent).toContain("1estimated reps");
  expect(screen.getByText(/Body tracking · Armed at the top/)).toBeInTheDocument();
  fireEvent.click(screen.getByRole("button", { name: "End set" }));
  expect(screen.getByLabelText("Reps for this set")).toHaveValue(1);
  expect(screen.getByRole("list", { name: "Bench-press rep times" }).textContent).toMatch(/Start .*Bottom .*Finish .*Body tracking/);
  fireEvent.change(screen.getByLabelText("Reps for this set"), { target: { value: "2" } });
  expect(screen.getByLabelText("Reps for this set")).toHaveValue(2); expect(stop).toHaveBeenCalled();
  fireEvent.click(screen.getByRole("button", { name: "Discard" }));
  expect(URL.revokeObjectURL).toHaveBeenCalledWith("blob:local"); expect(screen.queryByRole("heading", { name: "Bench-press review" })).not.toBeInTheDocument();
});
it("keeps the raw observed bar trace while showing a conflicting stretch for review", async () => {
  setup(); render(<RecordCamera exerciseName="Bench press" profile="bench" barbell />);
  await start(true);
  let raw: ReturnType<Trail["snapshot"]> = [];
  act(() => { const s = signals(true); s.hold(0, 12); s.rep(true); s.hold(0, 20); raw = equipment?.trail.snapshot() ?? []; });
  expect(screen.getByText("estimated reps").parentElement?.textContent).toContain("0estimated reps");
  expect(screen.getByText(/1 stretch needs review/)).toBeInTheDocument();
  fireEvent.click(screen.getByRole("button", { name: "End set" }));
  expect(screen.getByRole("list", { name: "Bench-press stretches to review" }).textContent).toContain("Reliable body and bar signals disagreed.");
  expect(screen.getByRole("heading", { name: "Tap to track bar: replay" })).toBeInTheDocument();
  const line = document.querySelector("polyline");
  expect(line?.getAttribute("points")?.split(" ")).toHaveLength(raw[0]!.length);
  await act(async () => { fireEvent.click(screen.getByRole("button", { name: "Retake" })); });
  expect(URL.revokeObjectURL).toHaveBeenCalledWith("blob:local");
  expect(screen.queryByRole("list", { name: "Bench-press stretches to review" })).not.toBeInTheDocument();
});
it("does not count preview or countdown pose frames", async () => {
  setup(); render(<RecordCamera exerciseName="Bench press" profile="bench" barbell />);
  await act(async () => { fireEvent.click(screen.getByRole("button", { name: "Enable camera" })); });
  fireEvent.click(screen.getByRole("button", { name: "Enable body tracking" }));
  act(() => { const s = signals(); s.hold(0, 12); s.rep(); });
  fireEvent.click(screen.getByRole("button", { name: "Start set" }));
  act(() => { const s = signals(); s.hold(0, 12); s.rep(); });
  expect(screen.queryByText("estimated reps")).not.toBeInTheDocument();
  fireEvent.click(screen.getByRole("button", { name: "Cancel countdown" }));
  expect(screen.getByRole("button", { name: "Start set" })).toBeInTheDocument();
});
