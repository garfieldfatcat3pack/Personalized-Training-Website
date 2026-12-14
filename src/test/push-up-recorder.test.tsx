import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { RecordCamera } from "../components/record-camera";
import type { PoseFeed, PoseFrame } from "../lib/pose-tracking";

let poseFeed: PoseFeed | undefined;
vi.mock("../components/pose-overlay", () => ({ PoseOverlay: ({ feed }: { feed: PoseFeed }) => { poseFeed = feed; return null; } }));
class Recorder {
  static isTypeSupported() { return true; }
  mimeType = "video/webm"; state = "inactive";
  ondataavailable: ((e: { data: Blob }) => void) | null = null;
  onstop: (() => void) | null = null;
  start() { this.state = "recording"; }
  stop() { this.state = "inactive"; this.ondataavailable?.({ data: new Blob(["local clip"]) }); this.onstop?.(); }
}
function frame(timestamp: number, angle: number, height: number): PoseFrame {
  return { timestamp, width: 640, height: 480, joints: [
    { name: "left_shoulder", x: 100, y: 350 - height, visibility: .95, visible: true },
    { name: "left_elbow", x: 100 + height / 2 / Math.tan(angle * Math.PI / 360), y: 350 - height / 2, visibility: .95, visible: true },
    { name: "left_wrist", x: 100, y: 350, visibility: .95, visible: true },
    { name: "left_hip", x: 280, y: 250, visibility: .95, visible: true },
    { name: "left_ankle", x: 500, y: 350, visibility: .95, visible: true },
  ] };
}
afterEach(() => { cleanup(); vi.useRealTimers(); vi.restoreAllMocks(); vi.unstubAllGlobals(); poseFeed = undefined; });
it("counts a fed push-up only after recording starts and permits an in-tab correction", async () => {
  vi.useFakeTimers();
  vi.stubGlobal("MediaRecorder", Recorder);
  Object.defineProperty(window, "isSecureContext", { configurable: true, value: true });
  const stop = vi.fn();
  Object.defineProperty(navigator, "mediaDevices", { configurable: true, value: { getUserMedia: vi.fn().mockResolvedValue({ getTracks: () => [{ stop }], getVideoTracks: () => [{ addEventListener: vi.fn() }] }) } });
  vi.spyOn(HTMLMediaElement.prototype, "play").mockResolvedValue();
  Object.defineProperty(URL, "createObjectURL", { configurable: true, value: vi.fn(() => "blob:local") });
  Object.defineProperty(URL, "revokeObjectURL", { configurable: true, value: vi.fn() });
  render(<RecordCamera exerciseName="Push-up" profile="push-up" />);
  await act(async () => { fireEvent.click(screen.getByRole("button", { name: /^Enable camera$/ })); });
  fireEvent.click(screen.getByRole("button", { name: "Enable body tracking" }));
  const sendCycle = (t: number) => act(() => {
    [[170,160],[135,130],[90,95],[135,130],[170,160]].forEach(([angle = 170, h = 160], i) => {
      [0,80,160,240].forEach(dt => poseFeed?.push(frame(t + i * 320 + dt, angle, h)));
    });
  });
  sendCycle(0);
  expect(screen.queryByText("estimated reps")).not.toBeInTheDocument();
  fireEvent.change(screen.getByLabelText("Countdown before recording"), { target: { value: "3" } });
  fireEvent.click(screen.getByRole("button", { name: "Start set" }));
  await act(async () => { vi.advanceTimersByTime(3200); });
  sendCycle(performance.now() + 1);
  expect(screen.getByText("estimated reps").parentElement?.textContent).toContain("1estimated reps");
  fireEvent.click(screen.getByRole("button", { name: "End set" }));
  expect(screen.getByLabelText("Reps for this set")).toHaveValue(1);
  fireEvent.change(screen.getByLabelText("Reps for this set"), { target: { value: "2" } });
  expect(screen.getByLabelText("Reps for this set")).toHaveValue(2);
  expect(stop).toHaveBeenCalled();
  fireEvent.click(screen.getByRole("button", { name: "Discard" }));
  expect(URL.revokeObjectURL).toHaveBeenCalledWith("blob:local");
});
