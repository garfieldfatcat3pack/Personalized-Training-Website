import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { RecordCamera } from "../components/record-camera";
import type { BarLockState, Trail } from "../lib/bar-tracker";

let overlay: { trail: Trail; recordStart: () => number | null; onState: (s: BarLockState) => void } | undefined;
vi.mock("../components/bar-track-overlay", () => ({ BarTrackOverlay: (props: NonNullable<typeof overlay>) => { overlay = props; return null; } }));
class Recorder {
  static isTypeSupported() { return true; }
  mimeType = "video/webm"; state = "inactive";
  ondataavailable: ((e: { data: Blob }) => void) | null = null;
  onstop: (() => void) | null = null;
  start() { this.state = "recording"; }
  stop() { this.state = "inactive"; this.ondataavailable?.({ data: new Blob(["local clip"]) }); this.onstop?.(); }
}
function setup() {
  vi.useFakeTimers();
  vi.stubGlobal("MediaRecorder", Recorder);
  Object.defineProperty(window, "isSecureContext", { configurable: true, value: true });
  Object.defineProperty(navigator, "mediaDevices", { configurable: true, value: { getUserMedia: vi.fn().mockResolvedValue({ getTracks: () => [{ stop: vi.fn() }], getVideoTracks: () => [{ addEventListener: vi.fn() }] }) } });
  vi.spyOn(HTMLMediaElement.prototype, "play").mockResolvedValue();
  Object.defineProperty(URL, "createObjectURL", { configurable: true, value: vi.fn(() => "blob:local") });
  Object.defineProperty(URL, "revokeObjectURL", { configurable: true, value: vi.fn() });
}
async function startSet() {
  fireEvent.change(screen.getByLabelText("Countdown before recording"), { target: { value: "3" } });
  fireEvent.click(screen.getByRole("button", { name: "Start set" }));
  await act(async () => { vi.advanceTimersByTime(3200); });
}
afterEach(() => { cleanup(); vi.useRealTimers(); vi.restoreAllMocks(); vi.unstubAllGlobals(); overlay = undefined; });

it("offers Tap to track bar only for barbell lifts", async () => {
  setup();
  render(<RecordCamera exerciseName="Push-up" profile="push-up" />);
  await act(async () => { fireEvent.click(screen.getByRole("button", { name: /^Enable camera$/ })); });
  expect(screen.queryByRole("button", { name: "Tap to track bar" })).not.toBeInTheDocument();
});

it("records a set with no lock and shows that nothing was tracked", async () => {
  setup();
  render(<RecordCamera exerciseName="Back squat" profile="squat" barbell />);
  await act(async () => { fireEvent.click(screen.getByRole("button", { name: /^Enable camera$/ })); });
  fireEvent.click(screen.getByRole("button", { name: "Tap to track bar" }));
  expect(screen.getByRole("button", { name: "Start set" })).toBeEnabled();
  await startSet();
  fireEvent.click(screen.getByRole("button", { name: "End set" }));
  expect(screen.getByText("No plate was tracked in this set. The clip is still here to review.")).toBeInTheDocument();
  expect(screen.getByLabelText("Recorded set: Back squat")).toBeInTheDocument();
});

it("keeps tracked points for replay, shows the gap after lost tracking, and never uses distance or speed units", async () => {
  setup();
  render(<RecordCamera exerciseName="Deadlift" profile="deadlift" barbell />);
  await act(async () => { fireEvent.click(screen.getByRole("button", { name: /^Enable camera$/ })); });
  fireEvent.click(screen.getByRole("button", { name: "Tap to track bar" }));
  act(() => overlay?.onState("locked"));
  expect(screen.getByText(/the yellow dot should stay on the point you tapped/)).toBeInTheDocument();
  expect(overlay?.recordStart()).toBeNull();
  await startSet();
  expect(overlay?.recordStart()).not.toBeNull();
  act(() => {
    overlay?.trail.add({ t: 100, x: 0.4, y: 0.6 }); overlay?.trail.add({ t: 600, x: 0.4, y: 0.4 });
    overlay?.trail.breakSegment(); overlay?.onState("covered");
  });
  expect(screen.getByText(/Tap it again for a fresh trail/)).toBeInTheDocument();
  act(() => { overlay?.trail.add({ t: 1500, x: 0.41, y: 0.5 }); overlay?.trail.add({ t: 1900, x: 0.41, y: 0.6 }); });
  fireEvent.click(screen.getByRole("button", { name: "End set" }));
  expect(screen.getByRole("heading", { name: "Tap to track bar: replay" })).toBeInTheDocument();
  expect(screen.getByText(/in 2 trail segments/)).toBeInTheDocument();
  expect(screen.getByRole("list", { name: "Untracked gaps" }).textContent).toContain("Not tracked: 0.6 s to 1.5 s");
  expect(document.body.textContent).not.toMatch(/\d\s?(cm|mm|m\/s|in\/s|inches)\b/);
  fireEvent.click(screen.getByRole("button", { name: "Discard" }));
  expect(screen.queryByRole("heading", { name: "Tap to track bar: replay" })).not.toBeInTheDocument();
});
