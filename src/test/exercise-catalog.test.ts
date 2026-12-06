import { describe, expect, it } from "vitest";
import { addCustomExercise, findExercise, readCustomExercises, searchExercises, CUSTOM_EXERCISES_KEY } from "@/lib/exercise-catalog";

const mem = () => { const m = new Map<string, string>(); return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v) }; };

describe("exercise catalog", () => {
  it("gives existing exercises fixed IDs and marks bar-path lifts", () => {
    expect(findExercise("back squat")?.id).toBe("back-squat");
    expect(findExercise("Bench press")?.barPath).toBe(true);
    expect(findExercise("Dead bug")?.barPath).toBe(false);
  });
  it("searches by part of the name", () => {
    expect(searchExercises("dead").map(e => e.name)).toContain("Deadlift");
  });
  it("saves a custom exercise once and rejects blank names", () => {
    const s = mem();
    addCustomExercise(s, "  Sled   push ");
    addCustomExercise(s, "sled push");
    expect(readCustomExercises(s)).toEqual(["Sled push"]);
    expect(() => addCustomExercise(s, "   ")).toThrow();
    expect(searchExercises("sled", readCustomExercises(s))[0]?.id).toBe("custom-sled-push");
    expect(s.getItem(CUSTOM_EXERCISES_KEY)).toBe('["Sled push"]');
  });
});
