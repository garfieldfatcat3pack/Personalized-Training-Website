import { describe, expect, it } from "vitest";
import { classifyCameraError, formatElapsed, pickRecordingFormat } from "../lib/camera-recording";

describe("camera recording rules", () => {
  it("picks the first supported format at runtime", () => {
    expect(pickRecordingFormat({ isTypeSupported: t => t === "video/mp4" })).toEqual({ mode: "record", mimeType: "video/mp4" });
  });
  it("falls back to preview-only without MediaRecorder or formats", () => {
    expect(pickRecordingFormat(undefined)).toEqual({ mode: "preview-only" });
    expect(pickRecordingFormat({ isTypeSupported: () => false })).toEqual({ mode: "preview-only" });
  });
  it("classifies camera failures", () => {
    const err = (name: string) => Object.assign(new Error("x"), { name });
    expect(classifyCameraError(err("NotAllowedError"), false)).toBe("denied");
    expect(classifyCameraError(err("NotAllowedError"), true)).toBe("embedded");
    expect(classifyCameraError(err("NotReadableError"), false)).toBe("busy");
    expect(classifyCameraError(err("NotFoundError"), false)).toBe("missing");
  });
  it("formats the elapsed timer", () => { expect(formatElapsed(65_400)).toBe("1:05"); });
});
