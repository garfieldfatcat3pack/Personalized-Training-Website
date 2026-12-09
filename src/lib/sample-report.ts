// Illustrated homepage example only. Never read from or written to workout history.
export type Point = [number, number] | null;
export type DemoLiftId = "bench" | "curl" | "pushup";
export type SessionEntry = { date: string; load: number | null; reps: number; unit: "lb" | "bodyweight" };
export type ReportLift = {
  id: string; name: string; custom?: boolean; movement: boolean;
  sessions: SessionEntry[];
  movementByMonth?: Record<string, { typical: number; reps: number }>;
  pattern?: { text: string; focus: string; rep: number };
};

const NUMBER_WORDS = ["zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven", "twelve"];
export const repWord = (n: number) => NUMBER_WORDS[n] ?? String(n);
export const monthOf = (date: string) => date.slice(0, 7);
export function monthLabel(month: string): string {
  const [y = 2026, m = 1] = month.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, 15)).toLocaleDateString("en-US", { month: "long", year: "numeric", timeZone: "UTC" });
}
export function shortDate(date: string): string {
  return new Date(`${date}T12:00:00Z`).toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "UTC" });
}
const fmt = (s: SessionEntry) => s.unit === "bodyweight" ? `${s.reps} reps at bodyweight` : `${s.load} lb × ${s.reps}`;

export type Comparison = { kind: "baseline" | "load" | "reps" | "none"; takeaway: string; vsPrevious: string; sessions: number };

/** Compares the best set of a month with the first comparable session and the previous month. */
export function compareMonth(sessions: SessionEntry[], month: string): Comparison {
  const sorted = [...sessions].sort((a, b) => a.date.localeCompare(b.date));
  const upTo = sorted.filter(s => monthOf(s.date) <= month);
  const inMonth = upTo.filter(s => monthOf(s.date) === month);
  const count = inMonth.length;
  if (!count) return { kind: "none", takeaway: "No sessions logged this month.", vsPrevious: "", sessions: 0 };
  const latest = inMonth[inMonth.length - 1]!;
  if (upTo.length === 1) return { kind: "baseline", takeaway: "Baseline established.", vsPrevious: "First month with this lift.", sessions: count };
  const prevMonth = upTo.filter(s => monthOf(s.date) < month);
  if (latest.unit === "bodyweight") {
    const first = upTo.find(s => s.unit === "bodyweight")!;
    const diff = latest.reps - first.reps;
    const prev = prevMonth.filter(s => s.unit === "bodyweight").at(-1);
    return {
      kind: "reps", sessions: count,
      takeaway: first === latest ? "Baseline established." : `${first.reps} reps to ${latest.reps} reps at bodyweight. ${diff >= 0 ? "Up" : "Down"} ${Math.abs(diff)} ${Math.abs(diff) === 1 ? "rep" : "reps"} at the same load.`,
      vsPrevious: prev ? `Previous month: ${fmt(prev)}.` : "No previous month logged.",
    };
  }
  const first = upTo.find(s => s.unit === "lb" && s.reps === latest.reps);
  const prev = prevMonth.filter(s => s.unit === "lb" && s.reps === latest.reps).at(-1);
  if (!first || first === latest || first.load === null || latest.load === null) {
    return { kind: "baseline", takeaway: `Baseline established at ${repWord(latest.reps)} reps.`, vsPrevious: "No earlier comparable session.", sessions: count };
  }
  const diff = latest.load - first.load;
  return {
    kind: "load", sessions: count,
    takeaway: `${fmt(first)} to ${fmt(latest)}. ${diff === 0 ? "Same load" : `${diff > 0 ? "Up" : "Down"} ${Math.abs(diff)} lb`} at ${repWord(latest.reps)} reps.`,
    vsPrevious: prev ? `Previous month: ${fmt(prev)}.` : "No previous month at this rep count.",
  };
}

/** Largest gap between paired observed/reference points, skipping hidden samples. */
export function largestGap(observed: Point[], reference: Point[]): { offset: number; at: number } | null {
  let best: { offset: number; at: number } | null = null;
  observed.forEach((p, i) => {
    const r = reference[i];
    if (!p || !r) return;
    const offset = Math.hypot(p[0] - r[0], p[1] - r[1]);
    if (!best || offset > best.offset) best = { offset, at: i / Math.max(1, observed.length - 1) };
  });
  return best;
}
export function phaseName(at: number, phases: [string, string, string]): string {
  return at < 0.34 ? phases[0] : at < 0.67 ? phases[1] : phases[2];
}

const N = 21;
const range = (f: (t: number, i: number) => Point) => Array.from({ length: N }, (_, i) => f(i / (N - 1), i));

export type DemoRep = { observed: Point[]; reference: Point[]; confidence: number; hidden: string | null };
export type DemoLift = {
  id: DemoLiftId; name: string; view: string; measure: string; unit: string; benchmark: string;
  phases: [string, string, string]; reps: DemoRep[];
};

function benchRep(drift: number, hide: boolean, confidence: number): DemoRep {
  return {
    observed: range((t, i) => hide && i >= 9 && i <= 11 ? null : [50 + drift * Math.sin(Math.PI * t) + 4 * t, 88 - 76 * t]),
    reference: range(t => [50 + 6 * Math.sin(Math.PI * t) + 4 * t, 88 - 76 * t]),
    confidence, hidden: hide ? "Plate hidden behind the rack upright" : null,
  };
}
function curlRep(swing: number, confidence: number, hide = false): DemoRep {
  const arc = (t: number, s: number): Point => { const a = (Math.PI * 0.8) * t; return [30 + 44 * Math.sin(a) + s * Math.sin(Math.PI * t), 86 - 44 * (1 - Math.cos(a))]; };
  return { observed: range((t, i) => hide && i >= 13 && i <= 15 ? null : arc(t, swing)), reference: range(t => arc(t, 0)), confidence, hidden: hide ? "Wrist hidden behind the torso" : null };
}
function pushRep(depth: number, confidence: number, hide = false): DemoRep {
  const angle = (t: number, d: number): Point => [8 + 84 * t, 18 + (60 + d) * Math.sin(Math.PI * t)];
  return { observed: range((t, i) => hide && i >= 4 && i <= 6 ? null : angle(t, depth)), reference: range(t => angle(t, 0)), confidence, hidden: hide ? "Elbow hidden by the far arm" : null };
}

export const DEMO_LIFTS: DemoLift[] = [
  { id: "bench", name: "Barbell bench press", view: "Side view", measure: "Plate path", unit: "% of bar travel (video not calibrated)",
    benchmark: "Your selected bench rep · Nov 8", phases: ["near the chest", "halfway up", "near lockout"],
    reps: [benchRep(7, false, 0.92), benchRep(9, false, 0.9), benchRep(14, false, 0.88), benchRep(12, true, 0.71), benchRep(16, false, 0.84)] },
  { id: "curl", name: "Dumbbell curl", view: "Side view", measure: "Hand path", unit: "% of frame height (video not calibrated)",
    benchmark: "Your selected curl rep · Nov 12", phases: ["at the start", "halfway up", "near the top"],
    reps: [curlRep(3, 0.9), curlRep(4, 0.9), curlRep(6, 0.86, true), curlRep(8, 0.83), curlRep(10, 0.8)] },
  { id: "pushup", name: "Push-up", view: "Side view", measure: "Elbow motion", unit: "% of elbow range (video not calibrated)",
    benchmark: "Your selected push-up rep · Nov 10", phases: ["on the way down", "at the bottom", "on the way up"],
    reps: [pushRep(-3, 0.91), pushRep(-4, 0.89), pushRep(-9, 0.87), pushRep(-12, 0.74, true), pushRep(-16, 0.82)] },
];

export const REPORT_MONTHS = ["2026-10", "2026-11", "2026-12"];
export const REPORT_LIFTS: ReportLift[] = [
  { id: "bench", name: "Barbell bench press", movement: true,
    sessions: [{ date: "2026-10-06", load: 135, reps: 5, unit: "lb" }, { date: "2026-10-20", load: 135, reps: 5, unit: "lb" }, { date: "2026-11-03", load: 140, reps: 5, unit: "lb" }, { date: "2026-11-17", load: 140, reps: 5, unit: "lb" }, { date: "2026-12-01", load: 145, reps: 5, unit: "lb" }],
    movementByMonth: { "2026-10": { typical: 14, reps: 30 }, "2026-11": { typical: 12, reps: 40 }, "2026-12": { typical: 11, reps: 20 } },
    pattern: { text: "Your last rep finished closer to the rack in 3 of 4 sets.", focus: "Compare the first and last reps next session.", rep: 5 } },
  { id: "curl", name: "Dumbbell curl", movement: true,
    sessions: [{ date: "2026-10-08", load: 25, reps: 10, unit: "lb" }, { date: "2026-11-05", load: 25, reps: 10, unit: "lb" }, { date: "2026-12-03", load: 30, reps: 10, unit: "lb" }],
    movementByMonth: { "2026-10": { typical: 9, reps: 30 }, "2026-11": { typical: 8, reps: 30 }, "2026-12": { typical: 10, reps: 30 } },
    pattern: { text: "The hand drifted forward on the final reps in 2 of 3 sets.", focus: "Watch rep 5 against rep 1 next set.", rep: 5 } },
  { id: "pushup", name: "Push-up", movement: true,
    sessions: [{ date: "2026-10-10", load: null, reps: 12, unit: "bodyweight" }, { date: "2026-11-07", load: null, reps: 14, unit: "bodyweight" }, { date: "2026-12-05", load: null, reps: 15, unit: "bodyweight" }],
    movementByMonth: { "2026-10": { typical: 10, reps: 36 }, "2026-11": { typical: 9, reps: 42 }, "2026-12": { typical: 8, reps: 45 } },
    pattern: { text: "Depth got shallower from rep 3 onward in 2 of 3 sets.", focus: "Check rep 4's bottom position next session.", rep: 4 } },
  { id: "row", name: "One-arm dumbbell row", movement: false,
    sessions: [{ date: "2026-11-12", load: 50, reps: 8, unit: "lb" }, { date: "2026-12-04", load: 55, reps: 8, unit: "lb" }] },
  { id: "paused-bench", name: "Paused bench", custom: true, movement: false,
    sessions: [{ date: "2026-12-06", load: 125, reps: 3, unit: "lb" }] },
];
