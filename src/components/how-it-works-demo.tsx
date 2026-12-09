import { useEffect, useRef, useState } from "react";
import { Link } from "@tanstack/react-router";
import { ArrowRight, Pause, Play, RotateCcw } from "lucide-react";
import { Button } from "./ui/button";
import {
  DEMO_LIFTS, REPORT_LIFTS, REPORT_MONTHS, compareMonth, largestGap, monthLabel, monthOf, phaseName, shortDate,
  type DemoLiftId, type Point,
} from "../lib/sample-report";

const REP_MS = 2200;
const reduced = () => typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

function segments(points: Point[]): string[] {
  const out: string[] = []; let cur: string[] = [];
  points.forEach(p => { if (p) cur.push(`${p[0].toFixed(1)},${p[1].toFixed(1)}`); else { if (cur.length > 1) out.push(cur.join(" ")); cur = []; } });
  if (cur.length > 1) out.push(cur.join(" "));
  return out;
}

export function HowItWorksDemo() {
  const [liftId, setLiftId] = useState<DemoLiftId>("bench");
  const [reportId, setReportId] = useState<string>("bench");
  const [month, setMonth] = useState(REPORT_MONTHS[REPORT_MONTHS.length - 1] ?? "2026-12");
  const [progress, setProgress] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [selectedRep, setSelectedRep] = useState<number | null>(null);
  const stage = useRef<HTMLDivElement>(null);
  const lift = DEMO_LIFTS.find(l => l.id === liftId)!;
  const total = lift.reps.length;

  useEffect(() => { if (reduced()) { setProgress(total); setSelectedRep(0); } else setPlaying(true); }, []);
  useEffect(() => {
    if (!playing) return;
    let frame = 0; let last = performance.now();
    const tick = (now: number) => {
      const dt = Math.max(0, now - last); last = now;
      setProgress(p => { const next = Math.min(total, p + dt / REP_MS); if (next >= total) setPlaying(false); return next; });
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [playing, total]);

  function chooseLift(id: DemoLiftId) {
    setLiftId(id); setReportId(id); setSelectedRep(null);
    if (reduced()) { setProgress(total); setSelectedRep(0); setPlaying(false); } else { setProgress(0); setPlaying(true); }
  }
  function jump(rep: number) { setPlaying(false); setSelectedRep(rep); }
  function replay() { setSelectedRep(null); setProgress(0); setPlaying(!reduced()); if (reduced()) { setProgress(total); setSelectedRep(0); } }

  const completed = Math.max(0, Math.floor(progress));
  const repIndex = selectedRep ?? Math.min(completed, total - 1);
  const t = selectedRep !== null || progress >= total ? 1 : progress % 1;
  const rep = lift.reps[repIndex] ?? lift.reps[0]!;
  const gap = largestGap(rep.observed, rep.reference);
  const dotIndex = Math.round(t * (rep.observed.length - 1));
  const dot = rep.observed.slice(0, dotIndex + 1).filter(Boolean).at(-1) ?? null;
  const visibleObserved = rep.observed.map((p, i) => i <= dotIndex ? p : null);
  const hiddenPoints = rep.reference.filter((_, i) => rep.observed[i] === null && i <= dotIndex);
  const counter = selectedRep !== null ? selectedRep + 1 : Math.min(completed, total);
  const caption = selectedRep !== null || progress >= total
    ? `Rep ${repIndex + 1} of ${total}. ${gap ? `The largest gap from your reference came ${phaseName(gap.at, lift.phases)}.` : "No comparable samples."}`
    : `Replaying rep ${repIndex + 1} of ${total}…`;

  const report = REPORT_LIFTS.find(l => l.id === reportId)!;
  const monthLifts = REPORT_LIFTS.filter(l => l.sessions.some(s => monthOf(s.date) <= month) && l.sessions.some(s => monthOf(s.date) === month));
  const shownReport = monthLifts.includes(report) ? report : (monthLifts[0] ?? report);
  const cmp = compareMonth(shownReport.sessions, month);
  const points = shownReport.sessions.filter(s => monthOf(s.date) <= month);
  const values: number[] = points.map(s => s.unit === "bodyweight" ? s.reps : s.load ?? 0);
  const lo = Math.min(...values) * 0.95; const hi = Math.max(...values) * 1.02 || 1;
  const span = Math.max(1, hi - lo);
  const gx = (i: number) => 12 + (points.length === 1 ? 44 : (i / (points.length - 1)) * 82);
  const gy = (v: number) => 52 - ((v - lo) / span) * 40;
  const mv = shownReport.movementByMonth?.[month];
  const prevMonth = REPORT_MONTHS[REPORT_MONTHS.indexOf(month) - 1];
  const mvPrev = prevMonth ? shownReport.movementByMonth?.[prevMonth] : undefined;
  const metricName = points[0]?.unit === "bodyweight" ? "Reps at the same load (bodyweight)" : "Load at the same rep count";

  return (
    <div className="walk">
      <div className="walk-grid">
        <div className="walk-stage" ref={stage} tabIndex={-1} aria-labelledby="walk-stage-title">
          <p className="walk-badge">Interactive example · sample values, not your data</p>
          <h3 id="walk-stage-title" className="walk-stage-title">Illustrated replay · {lift.name}</h3>
          <div className="walk-switch" role="group" aria-label="Example exercise">
            {DEMO_LIFTS.map(l => <Button key={l.id} variant="journalOutline" aria-pressed={l.id === liftId} onClick={() => chooseLift(l.id)}>{l.name}</Button>)}
          </div>
          <div className="walk-replay">
            <svg viewBox="0 0 100 100" role="img" aria-label={`${lift.measure}, rep ${repIndex + 1}: solid line is the observed path, dashed line is the reference.`}>
              <rect x="0" y="0" width="100" height="100" className="walk-bg" />
              <polyline points={segments(rep.reference).join(" ")} className="walk-ref" />
              {segments(visibleObserved).map((s, i) => <polyline key={i} points={s} className="walk-obs" />)}
              {hiddenPoints.map((p, i) => p && <circle key={i} cx={p[0]} cy={p[1]} r="1.2" className="walk-gapdot" />)}
              {dot && <circle cx={dot[0]} cy={dot[1]} r="3" className="walk-dot" />}
            </svg>
            <div className="walk-counter" aria-live="polite"><strong>{counter}</strong><span>/ {total} reps</span></div>
          </div>
          <ul className="walk-legend">
            <li><span className="walk-key walk-key-solid" aria-hidden="true" />Observed {lift.measure.toLowerCase()}</li>
            <li><span className="walk-key walk-key-dash" aria-hidden="true" />Reference: {lift.benchmark}</li>
          </ul>
          <div className="walk-reps" role="group" aria-label="Completed reps">
            {lift.reps.map((_, i) => i < completed || selectedRep !== null ? <Button key={i} variant="journalOutline" size="sm" aria-pressed={selectedRep === i} onClick={() => jump(i)}>Rep {i + 1}</Button> : null)}
            <Button variant="journalOutline" size="sm" onClick={() => playing ? setPlaying(false) : replay()} aria-label={playing ? "Pause replay" : "Replay from rep 1"}>{playing ? <Pause aria-hidden="true" /> : <RotateCcw aria-hidden="true" />}{playing ? "Pause" : "Replay"}</Button>
          </div>
          <p className="walk-caption" role="status">{caption}</p>
          <dl className="walk-measures">
            <div><dt>Difference from reference</dt><dd>{gap ? `Largest gap ${phaseName(gap.at, lift.phases)}: about ${Math.max(1, Math.round(gap.offset))}${lift.unit}` : "Not enough visible samples"}</dd></div>
            <div><dt>Tracking confidence</dt><dd>{Math.round(rep.confidence * 100)}% for rep {repIndex + 1}</dd></div>
            <div><dt>Tracking gaps</dt><dd>{rep.hidden ? `${rep.hidden} (dotted marks)` : "None in this rep"}</dd></div>
            <div><dt>Matched</dt><dd>{lift.name} · {lift.view} · start, scale and rep phase aligned</dd></div>
          </dl>
        </div>

        <ol className="walk-steps">
          <li>
            <span className="landing-step-number">01 / RECORD A SET</span>
            <h3>Choose an exercise, film a set, and play it back.</h3>
            <p>In the recorder you pick an exercise, see a live camera preview, then play the clip back with Retake and Discard. The camera asks for permission only when you tap Enable camera, and footage stays in your browser tab.</p>
            <p>This example starts on bench press. Switch to a dumbbell curl or a push-up to see how the measurement changes: plate path, hand path, or elbow motion.</p>
            <Button asChild variant="journal"><Link to="/log" hash="record">Record your workout <ArrowRight aria-hidden="true" /></Link></Button>
          </li>
          <li>
            <span className="landing-step-number">02 / COMPARE A REP</span>
            <h3>Pick a rep and check one thing.</h3>
            <p>Each finished rep adds a marker. Select one to jump to it. The solid line is the observed path; the dashed line is your chosen reference, matched to the same variation and camera view and aligned at the start, scale and rep phase.</p>
            <p>Offsets are in a stated unit. Centimetres would be used only for calibrated video, so this example uses a share of the movement instead. Confidence is shown separately, and hidden joints or plates are marked as gaps.</p>
            <p className="walk-note">Automatic rep detection and path comparison are not built yet. This replay is illustrated, and the estimates it describes are training aids, not medical or safety advice.</p>
          </li>
          <li id="sample-report" tabIndex={-1}>
            <span className="landing-step-number">03 / MONTHLY PROGRESS</span>
            <h3>See your monthly progress.</h3>
            <p className="walk-badge">Interactive example · monthly reports are not built yet</p>
            <div className="walk-switch" role="group" aria-label="Report month">
              {REPORT_MONTHS.map(m => <Button key={m} variant="journalOutline" size="sm" aria-pressed={m === month} onClick={() => setMonth(m)}>{monthLabel(m)}</Button>)}
            </div>
            <div className="walk-switch" role="group" aria-label="Logged exercises this month">
              {monthLifts.map(l => <Button key={l.id} variant="journalOutline" size="sm" aria-pressed={l === shownReport} onClick={() => { setReportId(l.id); if (DEMO_LIFTS.some(d => d.id === l.id)) chooseLift(l.id as DemoLiftId); }}>{l.name}{l.custom ? " (custom)" : ""}</Button>)}
            </div>
            <figure className="walk-graph">
              <figcaption>{shownReport.name} · {metricName}</figcaption>
              <svg viewBox="0 0 100 62" role="img" aria-label={`${metricName}: ${points.map(s => `${shortDate(s.date)} ${s.unit === "bodyweight" ? `${s.reps} reps` : `${s.load} lb × ${s.reps}`}`).join(", ")}`}>
                <line x1="10" y1="54" x2="96" y2="54" className="walk-axis" />
                {points.length > 1 && <polyline points={points.map((s, i) => `${gx(i)},${gy(values[i] ?? 0)}`).join(" ")} className="walk-line" />}
                {points.map((s, i) => <g key={s.date}><circle cx={gx(i)} cy={gy(values[i] ?? 0)} r="1.8" className={monthOf(s.date) === month ? "walk-pt walk-pt-now" : "walk-pt"} />
                  <text x={gx(i)} y={gy(values[i] ?? 0) - 3.5} textAnchor="middle" className="walk-val">{values[i]}</text>
                  <text x={gx(i)} y="60" textAnchor="middle" className="walk-date">{shortDate(s.date)}</text></g>)}
              </svg>
            </figure>
            <p className="walk-takeaway">{cmp.takeaway}</p>
            <dl className="walk-measures">
              <div><dt>Compared with first comparable session</dt><dd>{cmp.kind === "baseline" ? "This is the first one." : cmp.takeaway.split(". ")[0] + "."}</dd></div>
              <div><dt>Compared with the previous month</dt><dd>{cmp.vsPrevious}</dd></div>
              <div><dt>Sessions completed</dt><dd>{cmp.sessions} in {monthLabel(month)}</dd></div>
              {mv ? <div><dt>Typical difference from reference</dt><dd>About {mv.typical}% of the movement{mvPrev ? ` (was ${mvPrev.typical}% last month)` : ""}, from {mv.reps} reps</dd></div>
                : <div><dt>Movement data</dt><dd>Logged manually, so only training metrics are shown.</dd></div>}
            </dl>
            {shownReport.pattern && mv && <div className="walk-pattern"><p><strong>{shownReport.pattern.text}</strong> {shownReport.pattern.focus}</p>
              <Button variant="journalOutline" size="sm" onClick={() => { chooseLift(shownReport.id as DemoLiftId); jump(shownReport.pattern!.rep - 1); stage.current?.scrollIntoView({ behavior: reduced() ? "instant" : "smooth", block: "nearest" }); stage.current?.focus({ preventScroll: true }); }}><Play aria-hidden="true" />Open rep {shownReport.pattern.rep} replay</Button></div>}
            <p className="walk-note">Sample values only. Nothing here is added to your workout history.</p>
            <Button asChild variant="journalOutline"><Link to="/plan">Training plan <ArrowRight aria-hidden="true" /></Link></Button>
          </li>
        </ol>
      </div>
    </div>
  );
}
