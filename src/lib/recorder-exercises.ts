import { z } from "zod";
import { EXERCISES, EXERCISE_ALIASES, findExercise, readCustomExercises, slug, validCustomName, RECORDER_EXERCISES_KEY } from "./exercise-catalog";
import { hasCurrentAcceptance } from "./journal-data";

export { RECORDER_EXERCISES_KEY } from "./exercise-catalog";
export const MOVEMENT_PROFILES = [
  { id: "manual", name: "Manual reps" },
  { id: "push-up", name: "Push-up" },
  { id: "bench", name: "Bench press" },
  { id: "squat", name: "Squat" },
  { id: "deadlift", name: "Deadlift" },
  { id: "row", name: "Row" },
  { id: "dumbbell-press", name: "Dumbbell press" },
  { id: "curl", name: "Curl" },
] as const;
const profileSchema = z.enum(["manual", "push-up", "bench", "squat", "deadlift", "row", "dumbbell-press", "curl"]);
export type MovementProfile = z.infer<typeof profileSchema>;
const entrySchema = z.object({
  id: z.string().min(1).max(160).regex(/^[a-z0-9-]+$/),
  name: z.string().refine(name => validCustomName(name) === name),
  custom: z.boolean(), favorite: z.boolean(), hidden: z.boolean(), profile: profileSchema,
}).strict();
const preferencesSchema = z.object({ version: z.literal(1), entries: z.array(entrySchema), selectedId: z.string().nullable() }).strict()
  .refine(value => new Set(value.entries.map(e => e.id)).size === value.entries.length);
export type RecorderExercise = z.infer<typeof entrySchema>;
export type ExercisePreferences = z.infer<typeof preferencesSchema>;
type Reader = Pick<Storage, "getItem">;
type Writer = Reader & Pick<Storage, "setItem">;

export function defaultProfile(id: string): MovementProfile {
  if (id.includes("curl")) return "curl";
  if (id.includes("row")) return "row";
  if (id.includes("dumbbell") && /press/.test(id)) return "dumbbell-press";
  if (/bench/.test(id)) return "bench";
  if (/squat/.test(id)) return "squat";
  if (/deadlift/.test(id)) return "deadlift";
  if (id === "push-up") return "push-up";
  return "manual";
}

export function readExercisePreferences(storage: Reader): ExercisePreferences {
  const raw = storage.getItem(RECORDER_EXERCISES_KEY);
  if (raw === null) return { version: 1, entries: [], selectedId: null };
  try { return preferencesSchema.parse(JSON.parse(raw)); }
  catch { throw new Error("Saved exercise choices could not be opened. Nothing has been changed."); }
}

export function listRecorderExercises(storage: Reader, preferences: ExercisePreferences): RecorderExercise[] {
  const catalog: RecorderExercise[] = EXERCISES.map(e => ({ id: e.id, name: e.name, custom: false, favorite: false, hidden: false, profile: defaultProfile(e.id) }));
  const legacy = readCustomExercises(storage).filter(name => !findExercise(name)).map(name => ({ id: `custom-${slug(name)}`, name, custom: true, favorite: false, hidden: false, profile: "manual" as const }));
  const all = new Map([...catalog, ...legacy].map(e => [e.id, e]));
  preferences.entries.forEach(e => all.set(e.id, e));
  return [...all.values()];
}

export function rankRecorderExercises(exercises: RecorderExercise[], query: string, today: string[], hidden = false): RecorderExercise[] {
  const todayIds = new Set(today.map(name => findExercise(name)?.id ?? `custom-${slug(name)}`));
  const todayNames = new Set(today.map(name => name.toLowerCase()));
  const isToday = (e: RecorderExercise) => todayIds.has(e.id) || todayNames.has(e.name.toLowerCase());
  const q = query.trim().toLowerCase();
  return exercises.filter(e => e.hidden === hidden && [e.name, ...(EXERCISE_ALIASES[e.id] ?? [])].some(name => name.toLowerCase().includes(q)))
    .sort((a, b) => Number(isToday(b)) - Number(isToday(a)) || Number(b.favorite) - Number(a.favorite) || a.name.localeCompare(b.name));
}

export function writeExercisePreferences(storage: Writer, value: ExercisePreferences): void {
  if (!hasCurrentAcceptance(storage)) throw new Error("Accept the current journal notice before saving exercise choices.");
  // Re-read before each edit: never replace malformed saved preferences.
  readExercisePreferences(storage);
  storage.setItem(RECORDER_EXERCISES_KEY, JSON.stringify(preferencesSchema.parse(value)));
}

export function updateRecorderExercise(storage: Writer, id: string, patch: Partial<Pick<RecorderExercise, "name" | "favorite" | "hidden" | "profile">>): ExercisePreferences {
  const preferences = readExercisePreferences(storage);
  const all = listRecorderExercises(storage, preferences);
  const existing = all.find(e => e.id === id);
  if (!existing) throw new Error("Choose an exercise first.");
  const name = patch.name === undefined ? existing.name : validCustomName(patch.name);
  if (!name) throw new Error("Enter an exercise name of 1 to 80 characters.");
  if (all.some(e => e.id !== id && e.name.toLowerCase() === name.toLowerCase())) throw new Error("That exercise name already exists, including hidden exercises.");
  const updated = { ...existing, ...patch, name };
  const next = { ...preferences, entries: [...preferences.entries.filter(e => e.id !== id), updated] };
  writeExercisePreferences(storage, next);
  return next;
}

export function createRecorderExercise(storage: Writer, input: string, profile: MovementProfile = "manual"): ExercisePreferences {
  const name = validCustomName(input);
  if (!name) throw new Error("Enter an exercise name of 1 to 80 characters.");
  const preferences = readExercisePreferences(storage);
  const all = listRecorderExercises(storage, preferences);
  if (findExercise(name) || all.some(e => e.name.toLowerCase() === name.toLowerCase())) throw new Error("That exercise already exists. Check the list and hidden exercises.");
  const id = `custom-${crypto.randomUUID()}`;
  const exercise: RecorderExercise = { id, name, custom: true, favorite: false, hidden: false, profile };
  const next = { ...preferences, selectedId: id, entries: [...preferences.entries, exercise] };
  writeExercisePreferences(storage, next);
  return next;
}