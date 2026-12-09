// Browser-only helpers for the Record camera. Pure and testable; never log
// errors or stream details (training video is sensitive health data).

export const RECORDING_TYPES = [
  "video/webm;codecs=vp9",
  "video/webm;codecs=vp8",
  "video/webm",
  "video/mp4;codecs=avc1",
  "video/mp4",
] as const;

export type RecorderSupport =
  | { mode: "record"; mimeType: string }
  | { mode: "preview-only" };

type RecorderLike = { isTypeSupported?: (type: string) => boolean } | undefined;

export function pickRecordingFormat(recorder: RecorderLike): RecorderSupport {
  if (!recorder) return { mode: "preview-only" };
  if (typeof recorder.isTypeSupported !== "function") return { mode: "record", mimeType: "" };
  for (const type of RECORDING_TYPES) {
    try { if (recorder.isTypeSupported(type)) return { mode: "record", mimeType: type }; } catch { /* try next */ }
  }
  return { mode: "preview-only" };
}

export type CameraProblem = "denied" | "busy" | "missing" | "insecure" | "embedded" | "unsupported" | "unknown";

export function classifyCameraError(error: unknown, embedded: boolean): CameraProblem {
  const name = error instanceof Error || (typeof error === "object" && error !== null && "name" in error)
    ? String((error as { name?: unknown }).name ?? "") : "";
  if (name === "NotAllowedError" || name === "SecurityError" || name === "PermissionDeniedError") return embedded ? "embedded" : "denied";
  if (name === "NotReadableError" || name === "TrackStartError" || name === "AbortError") return "busy";
  if (name === "NotFoundError" || name === "DevicesNotFoundError" || name === "OverconstrainedError") return "missing";
  return "unknown";
}

export const CAMERA_MESSAGES: Record<CameraProblem, string> = {
  denied: "Camera permission was declined. Allow camera access for this site in your browser settings, then tap Enable camera again.",
  busy: "The camera is busy or could not start. Close other apps or tabs using it, then try again.",
  missing: "No camera was found on this device, or the chosen camera is unavailable. Try the other camera or enter reps manually.",
  insecure: "The camera only works on a secure (HTTPS) page. Open the standalone page below.",
  embedded: "This preview window is blocking the camera. Open the standalone page in a new tab to use it.",
  unsupported: "This browser cannot open a camera. Enter reps manually instead.",
  unknown: "The camera could not start. Try again, or enter reps manually.",
};

export const COUNTDOWN_OPTIONS = [3, 5, 10] as const;

export function formatElapsed(ms: number): string {
  const total = Math.max(0, Math.floor(ms / 1000));
  return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, "0")}`;
}
