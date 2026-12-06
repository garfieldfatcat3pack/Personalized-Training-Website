import { describe, expect, it } from "vitest";
import { acceptNotice, JOURNAL_KEY, ACCEPTANCE_KEY } from "../lib/journal-data";
import { CUSTOM_EXERCISES_KEY, findExercise } from "../lib/exercise-catalog";
import { createRecorderExercise, listRecorderExercises, rankRecorderExercises, readExercisePreferences, updateRecorderExercise, RECORDER_EXERCISES_KEY } from "../lib/recorder-exercises";

function storage(accepted = true) {
  const values = new Map<string, string>();
  const s = { getItem: (key: string) => values.get(key) ?? null, setItem: (key: string, value: string) => { values.set(key, value); } };
  if (accepted) acceptNotice(s, true, true);
  return s;
}
function selected(s: ReturnType<typeof storage>) {
  const preferences = readExercisePreferences(s);
  const exercise = listRecorderExercises(s, preferences).find(e => e.id === preferences.selectedId);
  if (!exercise) throw new Error("Expected selected custom exercise");
  return exercise;
}

describe("recorder exercise choices", () => {
  it("provides every requested starter lift and preserves older IDs", () => {
    for (const name of ["Push-up", "Barbell bench press", "Back squat", "Conventional deadlift", "Barbell row", "One-arm dumbbell row", "Flat dumbbell press", "Incline dumbbell press", "Dumbbell curl", "Barbell curl"]) expect(findExercise(name)).toBeDefined();
    expect(findExercise("Barbell bench press")?.id).toBe("bench-press");
    expect(findExercise("Conventional deadlift")?.id).toBe("deadlift");
  });
  it("adds Paused bench, favorites it and reads it back after reload", () => {
    const s = storage();
    createRecorderExercise(s, "Paused bench");
    const exercise = selected(s);
    updateRecorderExercise(s, exercise.id, { favorite: true });
    expect(selected(s)).toMatchObject({ name: "Paused bench", favorite: true, profile: "manual", id: exercise.id });
  });
  it("renames without changing IDs or older workouts", () => {
    const s = storage(); s.setItem(JOURNAL_KEY, '{"older":"Paused bench"}');
    createRecorderExercise(s, "Paused bench");
    const exercise = selected(s);
    updateRecorderExercise(s, exercise.id, { name: "Paused bench 2" });
    expect(selected(s).id).toBe(exercise.id);
    expect(selected(s).name).toBe("Paused bench 2");
    expect(s.getItem(JOURNAL_KEY)).toBe('{"older":"Paused bench"}');
  });
  it("hides and restores favorites without deleting the exercise", () => {
    const s = storage(); createRecorderExercise(s, "Paused bench"); const e = selected(s);
    updateRecorderExercise(s, e.id, { hidden: true, favorite: true });
    let p = readExercisePreferences(s);
    expect(rankRecorderExercises(listRecorderExercises(s, p), "Paused bench", []).map(item => item.id)).not.toContain(e.id);
    expect(rankRecorderExercises(listRecorderExercises(s, p), "Paused bench", [], true)[0]?.id).toBe(e.id);
    updateRecorderExercise(s, e.id, { hidden: false }); p = readExercisePreferences(s);
    expect(rankRecorderExercises(listRecorderExercises(s, p), "Paused bench", [])[0]).toMatchObject({ id: e.id, favorite: true });
  });
  it("puts today's exercises first, then favorites, and searches aliases", () => {
    const s = storage(); createRecorderExercise(s, "Paused bench"); const e = selected(s);
    updateRecorderExercise(s, e.id, { favorite: true }); const all = listRecorderExercises(s, readExercisePreferences(s));
    expect(rankRecorderExercises(all, "", ["Back squat"])[0]?.id).toBe("back-squat");
    expect(rankRecorderExercises(all, "", ["Back squat"])[1]?.name).toBe("Paused bench");
    expect(rankRecorderExercises(all, "conventional", [])[0]?.id).toBe("deadlift");
  });
  it("defaults custom lifts to manual and persists an explicitly selected profile", () => {
    const s = storage(); createRecorderExercise(s, "Paused bench"); const e = selected(s);
    expect(e.profile).toBe("manual");
    updateRecorderExercise(s, e.id, { profile: "bench" }); expect(selected(s).profile).toBe("bench");
  });
  it("does not write without current acceptance", () => {
    const s = storage(false); expect(s.getItem(ACCEPTANCE_KEY)).toBeNull();
    expect(() => createRecorderExercise(s, "Paused bench")).toThrow();
    expect(s.getItem(RECORDER_EXERCISES_KEY)).toBeNull();
  });
  it("reads legacy custom exercises without writing or replacing their key", () => {
    const s = storage(); s.setItem(CUSTOM_EXERCISES_KEY, '["Paused bench"]');
    const all = listRecorderExercises(s, readExercisePreferences(s));
    expect(all.find(e => e.name === "Paused bench")?.id).toBe("custom-paused-bench");
    updateRecorderExercise(s, "custom-paused-bench", { name: "Paused bench 2" });
    expect(s.getItem(CUSTOM_EXERCISES_KEY)).toBe('["Paused bench"]');
    expect(listRecorderExercises(s, readExercisePreferences(s)).filter(e => e.id === "custom-paused-bench")).toHaveLength(1);
  });
  it("rejects invalid, duplicate and hidden duplicate names without writes", () => {
    const s = storage(); createRecorderExercise(s, "Paused bench"); const e = selected(s);
    updateRecorderExercise(s, e.id, { hidden: true });
    const before = s.getItem(RECORDER_EXERCISES_KEY);
    for (const name of ["", " ", "x".repeat(81), "paused bench", "Barbell bench press"]) expect(() => createRecorderExercise(s, name)).toThrow();
    expect(() => updateRecorderExercise(s, e.id, { name: "Back squat" })).toThrow();
    expect(s.getItem(RECORDER_EXERCISES_KEY)).toBe(before);
  });
  it("never overwrites malformed preferences or claims a failed storage write succeeded", () => {
    const s = storage(); s.setItem(RECORDER_EXERCISES_KEY, "broken");
    expect(() => createRecorderExercise(s, "Paused bench")).toThrow();
    expect(s.getItem(RECORDER_EXERCISES_KEY)).toBe("broken");
    const good = storage();
    const failing = { getItem: good.getItem, setItem: () => { throw new Error("Storage blocked"); } };
    expect(() => createRecorderExercise(failing, "Paused bench")).toThrow();
    expect(good.getItem(RECORDER_EXERCISES_KEY)).toBeNull();
  });
});