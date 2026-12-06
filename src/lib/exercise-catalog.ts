// Fixed exercise IDs for the Record tab; existing journal records keep matching by name.
export type CatalogExercise = { id: string; name: string; barPath: boolean };
export const CUSTOM_EXERCISES_KEY = "training-journal-custom-exercises-v1";

const NAMES: Array<[string, boolean]> = [
  ["Back squat", true], ["Front squat", true], ["Paused back squat", true], ["Goblet squat", false],
  ["Bench press", true], ["Paused bench press", true], ["Dumbbell floor press", false], ["Dumbbell incline press", false],
  ["Deadlift", true], ["Romanian deadlift", true], ["Clean deadlift", true], ["Dumbbell Romanian deadlift", false],
  ["Hang power clean", true], ["Split jerk", true], ["Dumbbell overhead press", false],
  ["Cable row", false], ["Single-arm dumbbell row", false], ["Pull-up", false], ["Pike push-up", false],
  ["Reverse lunge", false], ["Dead bug", false], ["Single-leg calf raise", false],
  ["Standing broad jump", false], ["Lateral bound with controlled landing", false],
];

export const slug = (name: string) => name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
export const EXERCISES: CatalogExercise[] = NAMES.map(([name, barPath]) => ({ id: slug(name), name, barPath }));

export function findExercise(name: string): CatalogExercise | undefined {
  const wanted = name.trim().toLowerCase();
  return EXERCISES.find(e => e.name.toLowerCase() === wanted);
}

export function searchExercises(query: string, custom: string[] = []): CatalogExercise[] {
  const q = query.trim().toLowerCase();
  const all = [...EXERCISES, ...custom.filter(n => !findExercise(n)).map(name => ({ id: `custom-${slug(name)}`, name, barPath: false }))];
  return q ? all.filter(e => e.name.toLowerCase().includes(q)) : all;
}

export function validCustomName(name: string): string | null {
  const clean = name.trim().replace(/\s+/g, " ");
  return clean.length >= 1 && clean.length <= 80 && slug(clean) ? clean : null;
}

export function readCustomExercises(storage: Pick<Storage, "getItem">): string[] {
  try {
    const value: unknown = JSON.parse(storage.getItem(CUSTOM_EXERCISES_KEY) ?? "[]");
    return Array.isArray(value) ? value.filter((n): n is string => typeof n === "string" && validCustomName(n) === n).slice(0, 200) : [];
  } catch { return []; }
}

export function addCustomExercise(storage: Pick<Storage, "getItem" | "setItem">, name: string): string[] {
  const clean = validCustomName(name);
  if (!clean) throw new Error("Enter an exercise name of 1 to 80 characters.");
  const list = readCustomExercises(storage);
  if (findExercise(clean) || list.some(n => n.toLowerCase() === clean.toLowerCase())) return list;
  const next = [...list, clean];
  storage.setItem(CUSTOM_EXERCISES_KEY, JSON.stringify(next));
  return next;
}
