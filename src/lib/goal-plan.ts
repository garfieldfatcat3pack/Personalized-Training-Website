import { journalSchema, programSchema, hasCurrentAcceptance, JOURNAL_KEY, type Program } from "./journal-data";

export const GOALS = {
  recomp: { title: "Body recomposition", summary: "Full-body resistance training, with room for walking and recovery.", advice: "Body composition depends on nutrition, sleep and consistency as well as training. A shorter plan does not guarantee faster fat loss or muscle gain. Avoid crash diets; a registered dietitian can help with nutrition." },
  bench: { title: "Stronger bench", summary: "Repeated bench practice, upper-back work and balanced lower-body training.", advice: "Use a spotter or correctly positioned safeties for bench work. Finish sets with controlled technique and about 2–3 repetitions left; this plan does not prescribe a personal-record attempt." },
  powerlifting: { title: "Powerlifting strength", summary: "Squat, bench and deadlift practice, supported by accessory work.", advice: "Use a rack with safeties and a bench spotter or safeties. For a competition, work with a qualified coach on meet timing, commands and attempt selection; this is not a meet peak." },
  athletic: { title: "Athletic power", summary: "Low-volume jumps, single-leg strength and upper-body work for court and field athletes.", advice: "Practice jumps only if you already land comfortably with control. Stop before jump quality drops. Keep hard lower-body sessions away from games and demanding practices; reduce sets when sport workload is high. This is not a complete sport-skills or sprint program." },
} as const;

type Exercise = { name: string; reps: number; power?: boolean };
type Workout = { title: string; exercises: Exercise[] };
const exercise = (name: string, reps: number, power = false): Exercise => ({ name, reps, power });
function templates(p: Program): Workout[] {
  const gym = p.equipment === "gym";
  const squat = gym ? "Back squat" : "Goblet squat";
  const press = gym ? "Bench press" : "Dumbbell floor press";
  const hinge = gym ? "Romanian deadlift" : "Dumbbell Romanian deadlift";
  const row = gym ? "Cable row" : "Single-arm dumbbell row";
  const upper = [exercise(press, 8), exercise(row, 10), exercise("Dumbbell overhead press", 8)];
  const lower = [exercise(squat, 8), exercise(hinge, 8), exercise("Reverse lunge", 8)];
  if (p.goal === "bench") return [
    { title: "Bench strength & row", exercises: [exercise("Bench press", 6), exercise(row, 10), exercise("Dumbbell overhead press", 8)] },
    { title: "Lower-body strength", exercises: lower },
    { title: "Bench technique & upper back", exercises: [exercise("Paused bench press", 6), exercise(row, 10), exercise("Dumbbell incline press", 8)] },
    { title: "Lower body & trunk", exercises: [exercise(hinge, 8), exercise("Reverse lunge", 8), exercise("Dead bug", 8)] },
  ];
  if (p.goal === "powerlifting") return [
    { title: "Squat & bench", exercises: [exercise("Back squat", 5), exercise("Bench press", 5), exercise(row, 8)] },
    { title: "Deadlift & upper body", exercises: [exercise("Deadlift", 5), exercise("Dumbbell overhead press", 8), exercise(row, 8)] },
    { title: "Bench & squat technique", exercises: [exercise("Paused bench press", 5), exercise("Paused back squat", 5), exercise(hinge, 8)] },
    { title: "Bench volume & assistance", exercises: [exercise("Bench press", 6), exercise(row, 10), exercise("Reverse lunge", 8)] },
  ];
  if (p.goal === "athletic") return [
    { title: "Jump & lower-body strength", exercises: [exercise("Standing broad jump", 3, true), exercise(squat, 6), exercise("Reverse lunge", 6)] },
    { title: "Upper body & trunk", exercises: [...upper, exercise("Dead bug", 8)] },
    { title: "Lateral power & hinge", exercises: [exercise("Lateral bound with controlled landing", 3, true), exercise(hinge, 6), exercise("Single-leg calf raise", 10)] },
    { title: "Upper-body support", exercises: [exercise(press, 8), exercise(row, 10), exercise("Dead bug", 8)] },
  ];
  return p.days === 3 ? [
    { title: "Full body A", exercises: [exercise(squat, 10), exercise(press, 10), exercise(row, 10)] },
    { title: "Full body B", exercises: [exercise(hinge, 10), exercise("Dumbbell overhead press", 10), exercise("Reverse lunge", 10)] },
    { title: "Full body C", exercises: [exercise(squat, 10), exercise(press, 10), exercise(row, 10), exercise("Dead bug", 8)] },
  ] : [ { title: "Upper body A", exercises: upper }, { title: "Lower body A", exercises: lower }, { title: "Upper body B", exercises: upper }, { title: "Lower body B", exercises: [...lower, exercise("Dead bug", 8)] } ];
}

export function phaseFor(week: number, weeks: number): string {
  return week <= Math.floor(weeks / 3) ? "Foundation" : week <= Math.floor(weeks * 2 / 3) ? "Build" : "Consolidate";
}
export function isRecoveryWeek(week: number, weeks: number): boolean { return week % 4 === 0 || week === weeks; }
export function offsetDate(date: string, days: number): string { return new Date(Date.parse(`${date}T12:00:00Z`) + days * 86400000).toISOString().slice(0, 10); }

export function buildGoalPlan(input: Program) {
  const program = programSchema.parse(input);
  const workouts = templates(program).slice(0, program.days);
  const offsets = program.days === 3 ? [0, 2, 4] : [0, 1, 3, 4];
  const sessions = Array.from({ length: program.weeks }, (_, index) => {
    const week = index + 1;
    const phase = phaseFor(week, program.weeks);
    const recovery = isRecoveryWeek(week, program.weeks);
    return workouts.map((workout, slot) => ({
      id: `w${week}-${slot + 1}`, week, title: `${GOALS[program.goal].title} · ${workout.title}`,
      date: offsetDate(program.startDate, index * 7 + (offsets[slot] ?? 0)), status: "Planned" as const, log: [],
      plan: workout.exercises.map((m, i) => ({
        id: `p${i}`, name: m.name,
        unit: (m.power || ["Dead bug", "Single-leg calf raise"].includes(m.name) ? "" : "lb") as "" | "lb",
        target: { sets: recovery || (program.readiness === "returning" && phase === "Foundation") ? 2 : 3,
          reps: m.power ? m.reps : Math.max(3, m.reps - (phase === "Foundation" ? 0 : phase === "Build" ? 1 : 2)), load: null },
      })),
    }));
  }).flat();
  return journalSchema.parse({ version: 1, program, sessions });
}

export function saveNewGoalPlan(storage: Pick<Storage, "getItem" | "setItem">, input: Program): void {
  if (!hasCurrentAcceptance(storage)) throw new Error("Accept the journal notice first.");
  if (storage.getItem(JOURNAL_KEY) !== null) throw new Error("Existing journal records must not be overwritten.");
  storage.setItem(JOURNAL_KEY, JSON.stringify(buildGoalPlan(input)));
}