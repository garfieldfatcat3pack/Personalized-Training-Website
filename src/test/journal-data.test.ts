import { beforeEach, describe, expect, it, vi } from "vitest";
import { ACCEPTANCE_KEY, JOURNAL_KEY, TERMS_VERSION, acceptNotice, createBackup, deleteJournalData, hasCurrentAcceptance, journalSchema, replaceJournal, validateBackup } from "../lib/journal-data";
import { startTrainingJournal } from "../lib/training-journal";
import { reportLovableError } from "../lib/lovable-error-reporting";
import { CUSTOM_EXERCISES_KEY, RECORDER_EXERCISES_KEY } from "../lib/exercise-catalog";

function journal() {
  return { version: 1, sessions: Array.from({ length: 72 }, (_, index) => ({
    id: `w${Math.floor(index / 3) + 1}-${index % 3 + 1}`, week: Math.floor(index / 3) + 1,
    title: "Test session", date: "2026-12-07", status: "Completed",
    plan: [{ id: "p0", name: "Front squat", unit: "kg", target: { sets: 1, reps: 5, load: 45 } }],
    log: [{ id: "p0", name: "Front squat", unit: "kg", target: { sets: 1, reps: 5, load: 45 }, sets: [{ reps: 5, load: 45, done: true }], note: "Private test note" }],
  })) };
}

beforeEach(() => { localStorage.clear(); });

describe("Journal notice", () => {
  it("requires the 18-or-older confirmation before saving acceptance", () => {
    expect(() => acceptNotice(localStorage, false, true)).toThrow();
    expect(localStorage.length).toBe(0);
  });
  it("requires agreement to Terms and acknowledgment of Privacy before saving acceptance", () => {
    expect(() => acceptNotice(localStorage, true, false)).toThrow();
    expect(localStorage.length).toBe(0);
  });
  it("saves the acceptance date and terms version", () => {
    acceptNotice(localStorage, true, true, new Date("2026-12-05T20:00:00Z"));
    expect(JSON.parse(localStorage.getItem(ACCEPTANCE_KEY) ?? "null")).toEqual({ acceptedAt: "2026-12-05T20:00:00.000Z", termsVersion: "2026-12-05.2" });
  });
  it("blocks all journal initialization writes before acceptance", () => {
    startTrainingJournal()();
    expect(localStorage.length).toBe(0);
  });
  it("shows the notice again for changed Terms without touching existing records", () => {
    const original = JSON.stringify(journal());
    localStorage.setItem(JOURNAL_KEY, original);
    localStorage.setItem(ACCEPTANCE_KEY, JSON.stringify({ acceptedAt: "2026-12-05T20:00:00Z", termsVersion: "2026-12-05" }));
    expect(hasCurrentAcceptance(localStorage)).toBe(false);
    startTrainingJournal()();
    expect(localStorage.getItem(JOURNAL_KEY)).toBe(original);
    acceptNotice(localStorage, true, true);
    expect(localStorage.getItem(JOURNAL_KEY)).toBe(original);
  });
  it("never automatically expires current-version acceptance or training history", () => {
    const original = JSON.stringify(journal());
    localStorage.setItem(JOURNAL_KEY, original);
    localStorage.setItem(ACCEPTANCE_KEY, JSON.stringify({ acceptedAt: "2000-01-01T00:00:00Z", termsVersion: TERMS_VERSION }));
    expect(hasCurrentAcceptance(localStorage)).toBe(true);
    expect(localStorage.getItem(JOURNAL_KEY)).toBe(original);
  });
  it("opening existing training records never rewrites their saved bytes", () => {
    const original = JSON.stringify(journal(), null, 2);
    localStorage.setItem(JOURNAL_KEY, original);
    acceptNotice(localStorage, true, true);
    document.body.innerHTML = '<main id="main"></main><nav id="navigation"></nav><dialog id="dialog"></dialog><div id="notice"></div><strong id="storage-status"></strong>';
    const cleanup = startTrainingJournal();
    expect(localStorage.getItem(JOURNAL_KEY)).toBe(original);
    cleanup();
  });
});

describe("Local backup controls", () => {
  it("exports every journal key and preserves raw saved values with a date", () => {
    const original = JSON.stringify(journal(), null, 2);
    localStorage.setItem(JOURNAL_KEY, original);
    acceptNotice(localStorage, true, true);
    const backup = JSON.parse(createBackup(localStorage, new Date("2026-12-05T20:00:00Z")));
    expect(backup.exportedAt).toBe("2026-12-05T20:00:00.000Z");
    expect(backup.data).toEqual({ [JOURNAL_KEY]: original, [ACCEPTANCE_KEY]: localStorage.getItem(ACCEPTANCE_KEY) });
  });
  it("validates and restores all recorded training fields", () => {
    const original = JSON.stringify(journal());
    localStorage.setItem(JOURNAL_KEY, original);
    acceptNotice(localStorage, true, true);
    const raw = validateBackup(createBackup(localStorage));
    localStorage.setItem(JOURNAL_KEY, "previous");
    replaceJournal(localStorage, raw);
    expect(localStorage.getItem(JOURNAL_KEY)).toBe(original);
  });
  it("rejects invalid files without writing anything", () => {
    localStorage.setItem(JOURNAL_KEY, "original");
    expect(() => validateBackup('{"sessions":[]}')).toThrow();
    expect(localStorage.getItem(JOURNAL_KEY)).toBe("original");
  });
  it("rejects malformed sessions rather than only counting them", () => {
    const invalid = journal();
    const first = invalid.sessions[0];
    if (!first) throw new Error("Missing fixture");
    first.date = "2026-02-30";
    expect(journalSchema.safeParse(invalid).success).toBe(false);
  });
  it("never imports a file's acceptance or bypasses the current notice", () => {
    const original = JSON.stringify(journal());
    expect(() => replaceJournal(localStorage, original)).toThrow();
    expect(localStorage.getItem(JOURNAL_KEY)).toBeNull();
    acceptNotice(localStorage, true, true, new Date("2026-12-05T20:01:00Z"));
    const acceptance = localStorage.getItem(ACCEPTANCE_KEY);
    replaceJournal(localStorage, original);
    expect(localStorage.getItem(ACCEPTANCE_KEY)).toBe(acceptance);
  });
  it("deletes every journal key without deleting unrelated site storage", () => {
    localStorage.setItem(JOURNAL_KEY, "test");
    acceptNotice(localStorage, true, true);
    localStorage.setItem("unrelated", "keep");
    deleteJournalData(localStorage);
    expect(localStorage.getItem(JOURNAL_KEY)).toBeNull();
    expect(localStorage.getItem(ACCEPTANCE_KEY)).toBeNull();
    expect(localStorage.getItem("unrelated")).toBe("keep");
  });
  it("deletes custom exercises and recorder choices with all journal data", () => {
    localStorage.setItem(CUSTOM_EXERCISES_KEY, '["Paused bench"]');
    localStorage.setItem(RECORDER_EXERCISES_KEY, '{"favorite":"Paused bench"}');
    deleteJournalData(localStorage);
    expect(localStorage.getItem(CUSTOM_EXERCISES_KEY)).toBeNull();
    expect(localStorage.getItem(RECORDER_EXERCISES_KEY)).toBeNull();
  });
});

describe("Data-free error reporting", () => {
  it("reports no training input, thrown value or custom analytics event", () => {
    const report = vi.fn();
    window.__lovableReportRuntimeError = report;
    reportLovableError();
    expect(report).toHaveBeenCalledWith({ message: "Training Journal could not display this page.", filename: "/" });
    delete window.__lovableReportRuntimeError;
  });
});