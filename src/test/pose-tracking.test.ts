import { describe, expect, it } from "vitest";
import { PoseLandmarker } from "@mediapipe/tasks-vision";
import { SEGMENTS, JOINTS, createPoseFeed, missingJoints, nextTimestamp, selectLifter, setupMessage, toPoseFrame, visibleSegments, type RawLandmark } from "../lib/pose-tracking";

const body = (dx = 0, scale = 1, hide: number[] = []): RawLandmark[] => Array.from({ length: 33 }, (_, i) => ({ x: 0.3 + dx + (i % 2) * 0.1 * scale, y: 0.1 + (i / 33) * 0.8 * scale, visibility: hide.includes(i) ? 0.1 : 0.95 }));
describe("pose tracking", () => {
  it("uses only MediaPipe pose connections", () => {
    const official = new Set(PoseLandmarker.POSE_CONNECTIONS.map(c => `${c.start}-${c.end}`));
    SEGMENTS.forEach(([a, b]) => expect(official.has(`${JOINTS[a]}-${JOINTS[b]}`) || official.has(`${JOINTS[b]}-${JOINTS[a]}`)).toBe(true));
  });
  it("measures in native video pixels", () => {
    const f = toPoseFrame(body(), 10, 1920, 1080);
    expect(f.joints[0]!.x).toBeCloseTo(0.4 * 1920);
  });
  it("hides a segment when a joint is not visible and names it", () => {
    const f = toPoseFrame(body(0, 1, [27]), 1, 100, 100);
    expect(visibleSegments(f).some(([a, b]) => a.name === "left_ankle" || b.name === "left_ankle")).toBe(false);
    expect(setupMessage(missingJoints(f))).toBe("Bring your left ankle into frame.");
  });
  it("reports an empty frame", () => { expect(selectLifter([], null).status).toBe("empty"); });
  it("treats two similar people as ambiguous, keeps a clearly larger lifter", () => {
    expect(selectLifter([toPoseFrame(body(0), 1, 100, 100), toPoseFrame(body(0.4), 1, 100, 100)], null).status).toBe("ambiguous");
    expect(selectLifter([toPoseFrame(body(0, 1), 1, 100, 100), toPoseFrame(body(0.5, 0.3), 1, 100, 100)], null).status).toBe("tracking");
  });
  it("keeps the previously tracked lifter when a bystander appears", () => {
    const r = selectLifter([toPoseFrame(body(0.5), 1, 100, 100), toPoseFrame(body(0), 1, 100, 100)], { cx: 35, cy: 50 });
    expect(r.status).toBe("tracking"); expect(r.frame!.joints[0]!.x).toBeCloseTo(40);
  });
  it("keeps timestamps strictly increasing", () => { expect(nextTimestamp(5, 5)).toBe(6); expect(nextTimestamp(9, 5)).toBe(9); });
  it("feeds a short in-memory window", () => {
    const feed = createPoseFeed(1000); feed.push(toPoseFrame(body(), 0, 1, 1)); feed.push(toPoseFrame(body(), 2000, 1, 1));
    expect(feed.frames().length).toBe(1);
  });
});
