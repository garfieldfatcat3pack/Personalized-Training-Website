import { useEffect, useRef, useState } from "react";
import { formatSeconds, pointAt, trackedMs, trailGaps, type TrackedPath } from "../lib/bar-tracker";

/** Review replay of the tapped point: 2D image positions and elapsed time only, with gaps shown. */
export function BarTrackReplay({ clipUrl, label, path }: { clipUrl: string; label: string; path: TrackedPath }) {
  const video = useRef<HTMLVideoElement>(null);
  const [t, setT] = useState(0);
  useEffect(() => {
    let frame = 0;
    const tick = () => { frame = requestAnimationFrame(tick); const v = video.current; if (v) setT(prev => { const next = Math.round(v.currentTime * 1000); return next === prev ? prev : next; }); };
    tick();
    return () => cancelAnimationFrame(frame);
  }, []);
  const { segments, durationMs, width, height } = path;
  const gaps = trailGaps(segments, durationMs);
  const w = width || 16, h = height || 9; const unit = Math.min(w, h) / 160;
  const line = (pts: { x: number; y: number }[]) => pts.map(p => `${(p.x * w).toFixed(1)},${(p.y * h).toFixed(1)}`).join(" ");
  const now = pointAt(segments, t);
  const links = segments.flatMap((s, i) => {
    const a = segments[i - 1]?.at(-1), b = s[0];
    return a && b ? [{ a, b }] : [];
  });
  return <div className="stack">
    <h3>Tap to track bar: replay</h3>
    <div className="record-stage">
      <video ref={video} className="record-video" src={clipUrl} controls playsInline aria-label={label} />
      {!!segments.length && <svg className="record-overlay" viewBox={`0 0 ${w} ${h}`} preserveAspectRatio="xMidYMid meet" aria-hidden="true">
        {segments.map((s, i) => <g key={i}>
          <polyline points={line(s)} fill="none" stroke="var(--video-outline)" strokeOpacity=".55" strokeWidth={unit * 2.6} strokeLinecap="round" strokeLinejoin="round" />
          <polyline points={line(s)} fill="none" stroke="var(--equipment-track)" strokeOpacity=".45" strokeWidth={unit * 1.2} strokeLinecap="round" strokeLinejoin="round" />
          <polyline points={line(s.filter(p => p.t <= t))} fill="none" stroke="var(--equipment-track)" strokeWidth={unit * 1.8} strokeLinecap="round" strokeLinejoin="round" />

        </g>)}
        {links.map(({ a, b }, i) => <line key={i} x1={a.x * w} y1={a.y * h} x2={b.x * w} y2={b.y * h} stroke="var(--video-mark)" strokeWidth={unit} strokeDasharray={`${unit * 3} ${unit * 3}`} />)}
        {now && <circle cx={now.x * w} cy={now.y * h} r={unit * 3.2} fill="var(--equipment-track)" stroke="var(--video-outline)" strokeWidth={unit} />}
      </svg>}
    </div>
    {segments.length ? <>
      <p role="status" aria-live="off">Elapsed {formatSeconds(t)} of {formatSeconds(durationMs)} · {now ? "tapped point tracked at this moment" : "not tracked at this moment (gap)"}</p>
      <p>Tracked for {formatSeconds(trackedMs(segments))} of {formatSeconds(durationMs)}, in {segments.length} trail {segments.length === 1 ? "segment" : "segments"}. The yellow line is the 2D path of the tapped point in the camera picture; white dashes join places where tracking stopped.</p>
      {!!gaps.length && <ul aria-label="Untracked gaps">{gaps.map(g => <li key={g.from}>Not tracked: {formatSeconds(g.from)} to {formatSeconds(g.to)}</li>)}</ul>}
    </> : <p>No plate was tracked in this set. The clip is still here to review.</p>}
    <p className="muted aside-label">This shows where the tapped point appeared in the picture over time. It is an estimate, not a measurement of the equipment: no distance or speed is shown, because that needs a calibrated mode that does not exist yet. The points stay in this tab with the clip and are not saved or uploaded.</p>
  </div>;
}
