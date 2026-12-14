import { useEffect, useRef, useState } from "react";
import poseModel from "../assets/pose_landmarker_lite.task.asset.json";
import poseRuntime from "../../public/wasm/mediapipe-1.3.0/vision_wasm_internal.wasm.asset.json";
import {
  REQUIRED_JOINTS, missingJoints, nextTimestamp, selectLifter, setupMessage, toPoseFrame, visibleSegments,
  type LifterStatus, type PoseFeed, type PoseFrame,
} from "../lib/pose-tracking";

const MIN_INTERVAL_MS = 66; // about 15 inferences a second keeps phones responsive
const STALE_MS = 500;
const STATUS_TEXT: Record<LifterStatus, string> = {
  loading: "Loading body tracking on this device…",
  empty: "No one in frame. Step into view.",
  ambiguous: "More than one person is in frame. Tracking paused until only the lifter is clearly closest.",
  missing: "Tracking paused: shoulders and hips must be in view.",
  tracking: "Tracking one lifter.",
};

type Props = { video: React.RefObject<HTMLVideoElement | null>; mirrored: boolean; feed: PoseFeed; onFailed: () => void; nearSide?: boolean };

export function PoseOverlay({ video, mirrored, feed, onFailed, nearSide = false }: Props) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [status, setStatus] = useState<LifterStatus>("loading");
  const [setup, setSetup] = useState("");

  useEffect(() => {
    let cancelled = false; let frame = 0; let landmarker: { detectForVideo: Function; close: () => void } | null = null;
    let lastTs = 0; let lastRun = 0; let lastVideoTime = -1; let lastDrawn = 0;
    let previous: { cx: number; cy: number } | null = null;
    const ctx = () => canvas.current?.getContext("2d") ?? null;
    const clear = () => { const c = canvas.current; const g = ctx(); if (c && g) g.clearRect(0, 0, c.width, c.height); };
    const draw = (f: PoseFrame) => {
      const c = canvas.current; const g = ctx(); if (!c || !g) return;
      if (c.width !== f.width || c.height !== f.height) { c.width = f.width; c.height = f.height; }
      g.clearRect(0, 0, c.width, c.height);
      const s = Math.max(2, Math.min(f.width, f.height) / 160);
      g.strokeStyle = "#22d3ee"; g.lineWidth = s * 1.6; g.lineCap = "round";
      visibleSegments(f).forEach(([a, b]) => { g.beginPath(); g.moveTo(a.x, a.y); g.lineTo(b.x, b.y); g.stroke(); });
      g.fillStyle = "#ffffff";
      f.joints.filter(j => j.visible).forEach(j => { g.beginPath(); g.arc(j.x, j.y, s * 1.8, 0, Math.PI * 2); g.fill(); });
      lastDrawn = performance.now();
    };
    const loop = () => {
      if (cancelled) return;
      frame = requestAnimationFrame(loop);
      const v = video.current; const now = performance.now();
      if (lastDrawn && now - lastDrawn > STALE_MS) { clear(); lastDrawn = 0; feed.lost(); }
      if (!landmarker || !v || v.readyState < 2 || !v.videoWidth) return;
      if (now - lastRun < MIN_INTERVAL_MS || v.currentTime === lastVideoTime) return;
      lastRun = now; lastVideoTime = v.currentTime; lastTs = nextTimestamp(Math.round(now), lastTs);
      let result: { landmarks: { x: number; y: number; visibility?: number }[][] };
      try { result = landmarker.detectForVideo(v, lastTs); } catch { feed.lost(); clear(); return; }
      const w = v.videoWidth, h = v.videoHeight;
      const pick = selectLifter(result.landmarks.map(l => toPoseFrame(l, lastTs, w, h)), previous);
      if (pick.status !== "tracking" || !pick.frame) { previous = null; feed.lost(); clear(); lastDrawn = 0; setStatus(pick.status); setSetup(""); return; }
      const missing = missingJoints(pick.frame);
      setSetup(setupMessage(missing));
      if (!nearSide && missingJoints(pick.frame, REQUIRED_JOINTS).length) { previous = null; feed.lost(); clear(); lastDrawn = 0; setStatus("missing"); return; }
      previous = pick.center ?? null; setStatus("tracking"); draw(pick.frame); feed.push(pick.frame);
    };
    (async () => {
      try {
        const { PoseLandmarker } = await import("@mediapipe/tasks-vision");
        if (cancelled) return;
        // Loaded only from this mounted browser effect, never imported into SSR.
        const fileset = {
          wasmLoaderPath: "/wasm/mediapipe-1.3.0/vision_wasm_internal.js",
          wasmBinaryPath: poseRuntime.url,
        };
        const options = (delegate: "GPU" | "CPU") => ({ baseOptions: { modelAssetPath: poseModel.url, delegate }, runningMode: "VIDEO" as const, numPoses: 2, minPoseDetectionConfidence: 0.5, minPosePresenceConfidence: 0.5, minTrackingConfidence: 0.5 });
        let made;
        try { made = await PoseLandmarker.createFromOptions(fileset, options("GPU")); }
        catch { made = await PoseLandmarker.createFromOptions(fileset, options("CPU")); }
        if (cancelled) { made.close(); return; }
        landmarker = made; setStatus("empty"); loop();
      } catch { if (!cancelled) onFailed(); }
    })();
    return () => { cancelled = true; cancelAnimationFrame(frame); try { landmarker?.close(); } catch { /* already closed */ } landmarker = null; feed.clear(); };
  }, []);

  return <>
    <canvas ref={canvas} className={mirrored ? "record-overlay mirrored" : "record-overlay"} aria-hidden="true" />
    <div className="record-track-status" role="status" aria-live="polite">
      <strong>{STATUS_TEXT[status]}</strong>{status === "tracking" && setup ? ` ${setup}` : ""}
    </div>
  </>;
}
