import { z } from "zod";
import { CUSTOM_EXERCISES_KEY, RECORDER_EXERCISES_KEY } from "./exercise-catalog";

export const JOURNAL_KEY = "training-program-demo-browser-v1";
export const ACCEPTANCE_KEY = "training-journal-notice-acceptance-v1";
export const TERMS_VERSION = "2026-12-05.2";
export const JOURNAL_KEYS = [JOURNAL_KEY, ACCEPTANCE_KEY] as const;

const date = z.string().regex(/^\d{4}-\d{2}-\d{2}$/).refine(value => {
  const parsed = new Date(`${value}T12:00:00Z`);
  return Number.isFinite(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value;
});
const timestamp = z.string().datetime();
const id = z.string().regex(/^[a-zA-Z0-9_-]+$/).min(1).max(80);
const target = z.object({
  sets: z.number().int().min(1),
  reps: z.number().int().min(1).max(1000),
  load: z.number().finite().min(0).max(2000).nullable(),
}).strict();
const movement = { id, name: z.string().min(1).max(80), unit: z.enum(["kg", "lb", ""]), target: target.nullable() };
const session = z.object({
  id, week: z.number().int().min(1).max(24), title: z.string().min(1).max(200), date,
  plan: z.array(z.object({ ...movement, target }).strict()).min(1),
  status: z.enum(["Planned", "In progress", "Completed"]),
  log: z.array(z.object({
    ...movement,
    sets: z.array(z.object({
      reps: z.number().int().min(1).max(1000).nullable(),
      load: z.number().finite().min(0).max(2000).nullable(),
      done: z.boolean(),
    }).strict()).min(1),
    note: z.string(),
  }).strict()),
}).strict().refine(value => new Set(value.plan.map(m => m.id)).size === value.plan.length && new Set(value.log.map(m => m.id)).size === value.log.length, "Duplicate movement identifiers");

export const programSchema = z.object({
  goal: z.enum(["recomp", "bench", "powerlifting", "athletic"]),
  weeks: z.union([z.literal(12), z.literal(18), z.literal(24)]),
  days: z.union([z.literal(3), z.literal(4)]),
  equipment: z.enum(["gym", "dumbbells"]),
  readiness: z.enum(["consistent", "returning"]),
  startDate: date,
}).strict().refine(value => !["bench", "powerlifting"].includes(value.goal) || value.equipment === "gym", "Barbell goals require gym equipment");
export type Program = z.infer<typeof programSchema>;
export const journalSchema = z.object({ version: z.literal(1), sessions: z.array(session).min(1).max(96), program: programSchema.optional() }).strict()
  .refine(value => new Set(value.sessions.map(s => s.id)).size === value.sessions.length, "Duplicate session identifiers")
  .refine(value => value.program
    ? value.sessions.length === value.program.weeks * value.program.days &&
      Array.from({ length: value.program.weeks }, (_, i) => i + 1).every(week => value.sessions.filter(s => s.week === week).length === value.program?.days)
    : value.sessions.length === 72, "Sessions must match the program");
export const acceptanceSchema = z.object({ acceptedAt: timestamp, termsVersion: z.string().min(1).max(80) }).strict();
export type Acceptance = z.infer<typeof acceptanceSchema>;

export function readAcceptance(storage: Pick<Storage, "getItem">): Acceptance | null {
  try {
    const result = acceptanceSchema.safeParse(JSON.parse(storage.getItem(ACCEPTANCE_KEY) ?? "null"));
    return result.success ? result.data : null;
  } catch { return null; }
}

export function hasCurrentAcceptance(storage: Pick<Storage, "getItem">): boolean {
  return readAcceptance(storage)?.termsVersion === TERMS_VERSION;
}

export function acceptNotice(storage: Pick<Storage, "setItem">, adult: boolean, agrees: boolean, now = new Date()): void {
  if (!adult || !agrees) throw new Error("Both confirmations are required.");
  storage.setItem(ACCEPTANCE_KEY, JSON.stringify({ acceptedAt: now.toISOString(), termsVersion: TERMS_VERSION }));
}

export function createBackup(storage: Pick<Storage, "getItem">, now = new Date()): string {
  // Keep raw values so exports retain every saved field, even a damaged original.
  const data = Object.fromEntries(JOURNAL_KEYS.map(key => [key, storage.getItem(key)]));
  return JSON.stringify({ format: "training-journal-backup", version: 1, exportedAt: now.toISOString(), data }, null, 2);
}

const backupSchema = z.object({
  format: z.literal("training-journal-backup"), version: z.literal(1), exportedAt: timestamp,
  data: z.object({ [JOURNAL_KEY]: z.string().nullable(), [ACCEPTANCE_KEY]: z.string().nullable() }).strict(),
}).strict();

export function validateBackup(text: string): string {
  try {
    const backup = backupSchema.parse(JSON.parse(text));
    const raw = backup.data[JOURNAL_KEY];
    if (raw === null) throw new Error("No journal records");
    journalSchema.parse(JSON.parse(raw));
    const acceptance = backup.data[ACCEPTANCE_KEY];
    if (acceptance !== null) acceptanceSchema.parse(JSON.parse(acceptance));
    return raw;
  } catch {
    throw new Error("This is not a valid Training Journal backup. Nothing has been changed.");
  }
}

export function replaceJournal(storage: Pick<Storage, "getItem" | "setItem">, validatedRaw: string): void {
  if (!hasCurrentAcceptance(storage)) throw new Error("Open the journal and accept the current notice before importing.");
  journalSchema.parse(JSON.parse(validatedRaw));
  // Consent belongs to this browser's user, never to an imported file.
  storage.setItem(JOURNAL_KEY, validatedRaw);
}

export function deleteJournalData(storage: Pick<Storage, "removeItem">): void {
  [...JOURNAL_KEYS, CUSTOM_EXERCISES_KEY, RECORDER_EXERCISES_KEY].forEach(key => storage.removeItem(key));
}