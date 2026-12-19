import { useEffect, useRef } from "react";
import { createBarTracker, tapToNormalized, toGray, workSize, type BarLockState, type Trail } from "../lib/bar-tracker";

const MIN_INTERVAL_MS = 45; // about 20 tracking steps a second
const TRAIL_MS = 1500;


type Props = {
  video: React.RefObject<HTMLVideoElement | null>; mirrored: boolean; trail: Trail;
  /** performance.now() at the start of the active set, or null outside a set. */
  recordStart: () => number | null;
  onState: (state: BarLockState) => void;
  onSample?: (point: { x: number; y: number } | null, timestamp: number) => void;
  /** Change this number to drop the current lock. */
  resetSignal: number;
};

/** "Tap to track bar": follows the tapped image patch on this device. Frames and points never leave the tab. */
export function BarTrackOverlay({ video, mirrored, trail, recordStart, onState, onSample, resetSignal }: Props) {
  const sampleRef = useRef(onSample);
  sampleRef.current = onSample;
  const canvas = useRef<HTMLCanvasElement>(null);
  const tracker = useRef(createBarTracker());
  const pending = useRef<{ x: number; y: number } | null>(null);
  const marker = useRef<{ x: number; y: number } | null>(null);
  const point = useRef<{ x: number; y: number } | null>(null);
  const reported = useRef<BarLockState>("none");
  const report = (s: BarLockState) => { if (reported.current !== s) { reported.current = s; onState(s); } };

  useEffect(() => {
    if (!resetSignal) return;
    tracker.current.unlock(); point.current = null; pending.current = null; marker.current = null; trail.breakSegment(); report("none");
  }, [resetSignal]);

  useEffect(() => {
    let frame = 0; let lastRun = 0; let lastVideoTime = -1; let lastFresh = performance.now(); let nativeWidth = 0, nativeHeight = 0; let gray = new Uint8Array(0);
    const work = document.createElement("canvas");
    const wctx = work.getContext("2d", { willReadFrequently: true });
    const colors = getComputedStyle(canvas.current ?? document.documentElement);
    const dot = colors.getPropertyValue("--equipment-track").trim();
    const outline = colors.getPropertyValue("--video-outline").trim();
    const light = colors.getPropertyValue("--video-mark").trim();
    const draw = (now: number) => {
      const c = canvas.current; const g = c?.getContext("2d"); if (!c || !g) return;
      g.clearRect(0, 0, c.width, c.height);
      const s = Math.max(2, Math.min(c.width, c.height) / 160);
      const p = point.current; const start = recordStart();
      if (p && start !== null) {
        const pts = trail.recent(now - start - TRAIL_MS);
        g.lineCap = "round"; g.lineWidth = s * 1.4;
        for (let i = 1; i < pts.length; i++) {
          const a = pts[i - 1], b = pts[i];
          if (!a || !b) continue;
          g.strokeStyle = dot; g.globalAlpha = Math.max(0.08, 1 - (now - start - b.t) / TRAIL_MS);
          g.beginPath(); g.moveTo(a.x * c.width, a.y * c.height); g.lineTo(b.x * c.width, b.y * c.height); g.stroke();
        }
      }
      g.globalAlpha = 1;
      if (p) {
        g.beginPath(); g.arc(p.x * c.width, p.y * c.height, s * 3, 0, Math.PI * 2);
        g.fillStyle = dot; g.fill(); g.lineWidth = s; g.strokeStyle = outline; g.stroke();
        g.beginPath(); g.arc(p.x * c.width, p.y * c.height, s * 4.2, 0, Math.PI * 2); g.lineWidth = s * 0.6; g.strokeStyle = light; g.stroke();
      } else if (marker.current) {
        const x = marker.current.x * c.width, y = marker.current.y * c.height, r = s * 7;
        for (const [color, width] of [[outline, s * 1.6], [light, s * 0.7]] as const) {
          g.strokeStyle = color; g.lineWidth = width; g.beginPath();
          g.moveTo(x - r, y); g.lineTo(x + r, y); g.moveTo(x, y - r); g.lineTo(x, y + r); g.stroke();
        }
      }
    };
    const loop = () => {
      frame = requestAnimationFrame(loop);
      const v = video.current; const c = canvas.current; const now = performance.now();
      if (!v || !c || !wctx) return;
      const lose = () => { tracker.current.unlock(); point.current = null; trail.breakSegment(); report("covered"); };
      if (point.current && now - lastFresh > 500) lose();
      if (v.readyState < 2 || !v.videoWidth || now - lastRun < MIN_INTERVAL_MS) { draw(now); return; }
      if (v.currentTime === lastVideoTime && !pending.current) { draw(now); return; }
      lastVideoTime = v.currentTime; lastFresh = now;
      lastRun = now;
      const vw = v.videoWidth, vh = v.videoHeight;
      if (nativeWidth && (nativeWidth !== vw || nativeHeight !== vh)) { tracker.current.unlock(); point.current = null; trail.breakSegment(); report("resized"); }
      nativeWidth = vw; nativeHeight = vh;
      if (c.width !== vw || c.height !== vh) { c.width = vw; c.height = vh; }
      const size = workSize(vw, vh);
      if (work.width !== size.width || work.height !== size.height) { work.width = size.width; work.height = size.height; gray = new Uint8Array(size.width * size.height); }
      const tap = pending.current; pending.current = null;
      if (tap || tracker.current.locked()) {
        let data: Uint8ClampedArray;
        try { wctx.drawImage(v, 0, 0, size.width, size.height); data = wctx.getImageData(0, 0, size.width, size.height).data; }
        catch { lose(); draw(now); return; }
        toGray(data, gray);
        if (tap) {
          trail.breakSegment();
          const r = tracker.current.lock(gray, size.width, size.height, tap.x, tap.y);
          if (r.ok) { point.current = tap; marker.current = null; report("locked"); } else { point.current = null; report(r.reason); }
        } else {
          const r = tracker.current.track(gray, size.width, size.height);
          if (r.status === "tracking") point.current = { x: r.x, y: r.y };
          else { point.current = null; trail.breakSegment(); report(r.reason); }
        }
        sampleRef.current?.(point.current, now);
        const start = recordStart();
        if (point.current && start !== null) trail.add({ t: now - start, x: point.current.x, y: point.current.y });
      }
      draw(now);
    };
    loop();
    return () => { cancelAnimationFrame(frame); tracker.current.unlock(); trail.breakSegment(); };
  }, []);

  function onPointerDown(e: React.PointerEvent<HTMLCanvasElement>) {
    const v = video.current; if (!v) return;
    const p = tapToNormalized(e.clientX, e.clientY, e.currentTarget.getBoundingClientRect(), v.videoWidth, v.videoHeight, mirrored);
    if (p) pending.current = p;
  }
  function onKeyDown(e: React.KeyboardEvent<HTMLCanvasElement>) {
    const step = e.shiftKey ? 0.005 : 0.02; const side = mirrored ? -1 : 1;
    const moves: Record<string, [number, number]> = { ArrowLeft: [-step * side, 0], ArrowRight: [step * side, 0], ArrowUp: [0, -step], ArrowDown: [0, step] };
    const move = moves[e.key];
    if (move) {
      e.preventDefault();
      const m = marker.current ?? point.current ?? { x: 0.5, y: 0.5 };
      if (point.current) { tracker.current.unlock(); point.current = null; trail.breakSegment(); report("none"); }
      marker.current = { x: Math.min(1, Math.max(0, m.x + move[0])), y: Math.min(1, Math.max(0, m.y + move[1])) };
    } else if ((e.key === "Enter" || e.key === " ") && marker.current) { e.preventDefault(); pending.current = marker.current; }
  }

  return <canvas ref={canvas} tabIndex={0} role="application" onPointerDown={onPointerDown} onKeyDown={onKeyDown}
    className={mirrored ? "record-overlay bar-overlay mirrored" : "record-overlay bar-overlay"}
    aria-label="Tap to track bar. Tap the center of the near plate or the end of the sleeve. With a keyboard, use the arrow keys to move the marker, then press Enter to lock." />;
}
