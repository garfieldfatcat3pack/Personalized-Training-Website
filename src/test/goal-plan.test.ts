import { beforeEach, describe, expect, it } from "vitest";
import { buildGoalPlan, isRecoveryWeek, phaseFor, saveNewGoalPlan } from "../lib/goal-plan";
import { JOURNAL_KEY, acceptNotice, createBackup, deleteJournalData, journalSchema, validateBackup, type Program } from "../lib/journal-data";
import { hasSavedTraining } from "../lib/journal-storage";
import { startTrainingJournal } from "../lib/training-journal";

const base: Program = { goal: "recomp", weeks: 18, days: 3, equipment: "dumbbells", readiness: "consistent", startDate: "2026-12-07" };
beforeEach(() => { localStorage.clear(); document.body.innerHTML = ""; location.hash = ""; });

describe("Goal-matched plans", () => {
  for (const goal of ["recomp", "bench", "powerlifting", "athletic"] as const) {
    for (const weeks of [12, 18, 24] as const) {
      for (const days of [3, 4] as const) {
        it(`${goal}: ${weeks} weeks × ${days} sessions, with no fictional results`, () => {
          const plan = buildGoalPlan({ ...base, goal, weeks, days, equipment: "gym" });
          expect(plan.sessions).toHaveLength(weeks * days);
          expect(new Set(plan.sessions.map(s => s.id)).size).toBe(weeks * days);
          expect(plan.sessions.every(s => s.status === "Planned" && s.log.length === 0)).toBe(true);
          expect(plan.sessions.every(s => s.plan.every(m => m.target.load === null))).toBe(true);
          expect(plan.sessions.filter(s => s.week === weeks)).toHaveLength(days);
          expect(journalSchema.safeParse(plan).success).toBe(true);
        });
      }
    }
  }
  it("powerlifting includes squat, bench and deadlift, not the imported Olympic-lift program", () => {
    const names = buildGoalPlan({ ...base, goal: "powerlifting", equipment: "gym" }).sessions.flatMap(s => s.plan.map(m => m.name));
    expect(names).toEqual(expect.arrayContaining(["Back squat", "Bench press", "Deadlift"]));
    expect(names).not.toContain("Split jerk");
  });
  it("bench goal has two weekly bench practices on a three-day plan", () => {
    const week = buildGoalPlan({ ...base, goal: "bench", equipment: "gym" }).sessions.filter(s => s.week === 1);
    expect(week.filter(s => s.plan.some(m => m.name.toLowerCase().includes("bench press")))).toHaveLength(2);
  });
  it("athletic goal includes low-volume unloaded jumps", () => {
    const jumps = buildGoalPlan({ ...base, goal: "athletic" }).sessions.flatMap(s => s.plan).filter(m => /jump|bound/.test(m.name));
    expect(jumps.length).toBe(36);
    expect(jumps.every(m => m.target.reps === 3 && m.target.load === null && m.unit === "")).toBe(true);
  });
  it("dumbbell recomp does not prescribe a barbell or bench", () => {
    const names = buildGoalPlan(base).sessions.flatMap(s => s.plan.map(m => m.name));
    expect(names).toContain("Dumbbell floor press");
    expect(names).not.toContain("Bench press");
    expect(names).not.toContain("Back squat");
  });
  it("barbell-specific goals reject unavailable equipment", () => {
    expect(() => buildGoalPlan({ ...base, goal: "powerlifting" })).toThrow();
    expect(() => buildGoalPlan({ ...base, goal: "bench" })).toThrow();
  });
  it("scheduled three-day workouts use day 1, 3 and 5, starting on the chosen date", () => {
    expect(buildGoalPlan(base).sessions.slice(0, 3).map(s => s.date)).toEqual(["2026-12-07", "2026-12-09", "2026-12-11"]);
  });
  it("scheduled four-day workouts use day 1, 2, 4 and 5", () => {
    expect(buildGoalPlan({ ...base, days: 4 }).sessions.slice(0, 4).map(s => s.date)).toEqual(["2026-12-07", "2026-12-08", "2026-12-10", "2026-12-11"]);
  });
  it("18-week phases span 1–6, 7–12 and 13–18", () => {
    expect([1, 6, 7, 12, 13, 18].map(w => phaseFor(w, 18))).toEqual(["Foundation", "Foundation", "Build", "Build", "Consolidate", "Consolidate"]);
  });
  it("recovery uses two sets every fourth week and in the final week", () => {
    const plan = buildGoalPlan(base);
    expect([4, 8, 12, 16, 18].every(w => isRecoveryWeek(w, 18))).toBe(true);
    expect(plan.sessions.filter(s => [4, 8, 12, 16, 18].includes(s.week)).every(s => s.plan.every(m => m.target.sets === 2))).toBe(true);
    expect(plan.sessions.find(s => s.week === 5)?.plan[0]?.target.sets).toBe(3);
  });
  it("returning lifters use two sets throughout foundation without changing duration", () => {
    const plan = buildGoalPlan({ ...base, readiness: "returning" });
    expect(plan.sessions.filter(s => s.week <= 6).every(s => s.plan.every(m => m.target.sets === 2))).toBe(true);
    expect(plan.sessions.find(s => s.week === 7)?.plan[0]?.target.sets).toBe(3);
    expect(plan.sessions).toHaveLength(54);
  });
  it("rejects mismatched program length in backups", () => {
    const plan = buildGoalPlan(base);
    expect(journalSchema.safeParse({ ...plan, sessions: plan.sessions.slice(1) }).success).toBe(false);
  });
});

describe("Private plan storage and journal compatibility", () => {
  it("previewing never writes and saving requires current acceptance", () => {
    buildGoalPlan(base);
    expect(localStorage.length).toBe(0);
    expect(() => saveNewGoalPlan(localStorage, base)).toThrow();
    expect(localStorage.getItem(JOURNAL_KEY)).toBeNull();
  });
  it("never overwrites an existing journal, even damaged or empty data", () => {
    acceptNotice(localStorage, true, true);
    for (const raw of ["", "damaged", JSON.stringify(buildGoalPlan(base))]) {
      localStorage.setItem(JOURNAL_KEY, raw);
      expect(() => saveNewGoalPlan(localStorage, base)).toThrow();
      expect(localStorage.getItem(JOURNAL_KEY)).toBe(raw);
    }
  });
  it("saves, recognizes, backs up and deletes variable-length plans using the original key", () => {
    acceptNotice(localStorage, true, true);
    saveNewGoalPlan(localStorage, base);
    const raw = localStorage.getItem("training-program-demo-browser-v1");
    expect(raw).not.toBeNull();
    expect(hasSavedTraining(localStorage)).toBe(true);
    expect(validateBackup(createBackup(localStorage))).toBe(raw);
    deleteJournalData(localStorage);
    expect(localStorage.length).toBe(0);
  });
  it("loads a goal plan without changing its bytes and logs actual results through the existing journal", () => {
    acceptNotice(localStorage, true, true); saveNewGoalPlan(localStorage, base);
    const original = localStorage.getItem(JOURNAL_KEY);
    document.body.innerHTML = '<main id="main"></main><nav id="navigation"></nav><dialog id="dialog"></dialog><div id="notice"></div><strong id="storage-status"></strong>';
    location.hash = "#session/w1-1";
    const cleanup = startTrainingJournal();
    expect(localStorage.getItem(JOURNAL_KEY)).toBe(original);
    const start = document.querySelector<HTMLButtonElement>('[data-action="start"]');
    if (!start) throw new Error("Missing start action"); start.click();
    const reps = document.querySelector<HTMLInputElement>('[data-field="reps"]');
    if (!reps) throw new Error("Missing reps"); reps.value = "10"; reps.dispatchEvent(new Event("input", { bubbles: true }));
    const done = document.querySelector<HTMLButtonElement>('[data-action="done"]');
    if (!done) throw new Error("Missing set action"); done.click();
    const result = journalSchema.parse(JSON.parse(localStorage.getItem(JOURNAL_KEY) ?? "null"));
    expect(result.sessions[0]?.log[0]?.sets[0]).toEqual({ reps: 10, load: null, done: true });
    expect(result.program?.goal).toBe("recomp");
    cleanup();
  });
});