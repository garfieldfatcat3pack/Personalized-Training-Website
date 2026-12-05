import { afterEach, describe, expect, it, vi } from "vitest";
import { focusMainContent } from "../lib/focus-main";
import { acceptNotice, JOURNAL_KEY } from "../lib/journal-data";
import { startTrainingJournal } from "../lib/training-journal";

afterEach(() => { localStorage.clear(); document.body.innerHTML = ""; vi.restoreAllMocks(); });

describe("Accessible journal actions preserve training behavior", () => {
  it("skips to main without switching Program to Today or changing records", () => {
    document.body.innerHTML = '<main tabindex="-1"></main>';
    const main = document.querySelector("main");
    if (!main) throw new Error("Missing test main");
    main.scrollIntoView = vi.fn();
    window.history.replaceState(null, "", "/log#program/4");
    localStorage.setItem(JOURNAL_KEY, "existing training records");
    focusMainContent();
    expect(document.activeElement).toBe(main);
    expect(location.hash).toBe("#program/4");
    expect(localStorage.getItem(JOURNAL_KEY)).toBe("existing training records");
  });

  it("keeps invalid reps in the field, focuses the error and never completes the set", () => {
    acceptNotice(localStorage, true, true);
    document.body.innerHTML = '<main id="main" tabindex="-1"></main><nav id="navigation"></nav><dialog id="dialog"></dialog><div id="notice"></div><strong id="storage-status"></strong>';
    window.history.replaceState(null, "", "/log#session/w2-1");
    const cleanup = startTrainingJournal();
    const start = document.querySelector<HTMLButtonElement>('[data-action="start"]');
    if (!start) throw new Error("Missing start action");
    start.click();
    const reps = document.querySelector<HTMLInputElement>('[data-field="reps"]');
    const done = document.querySelector<HTMLButtonElement>('[data-action="done"]');
    if (!reps || !done) throw new Error("Missing set fields");
    reps.value = "0";
    reps.dispatchEvent(new Event("input", { bubbles: true }));
    const original = localStorage.getItem(JOURNAL_KEY);
    done.click();
    expect(reps.value).toBe("0");
    expect(document.activeElement).toBe(reps);
    expect(localStorage.getItem(JOURNAL_KEY)).toBe(original);
    cleanup();
  });

  it("starts swaps with a nonduplicate replacement and still blocks duplicate movements", () => {
    acceptNotice(localStorage, true, true);
    document.body.innerHTML = '<main id="main" tabindex="-1"></main><nav id="navigation"></nav><dialog id="dialog"></dialog><div id="notice"></div><strong id="storage-status"></strong>';
    const dialog = document.querySelector<HTMLDialogElement>("dialog");
    if (!dialog) throw new Error("Missing test dialog");
    dialog.showModal = vi.fn();
    dialog.close = vi.fn();
    window.history.replaceState(null, "", "/log#session/w2-1");
    const cleanup = startTrainingJournal();
    const swap = document.querySelector<HTMLButtonElement>('[data-action="swap"]');
    if (!swap) throw new Error("Missing swap action");
    swap.click();
    const replacement = dialog.querySelector<HTMLSelectElement>('select[name="replacement"]');
    const apply = dialog.querySelector<HTMLButtonElement>('button[type="submit"]');
    if (!replacement || !apply) throw new Error("Missing swap fields");
    expect(replacement.value).toBe("Back squat");
    expect(apply.disabled).toBe(false);
    const original = localStorage.getItem(JOURNAL_KEY);
    replacement.value = "Front squat";
    replacement.dispatchEvent(new Event("change", { bubbles: true }));
    expect(apply.disabled).toBe(true);
    expect(localStorage.getItem(JOURNAL_KEY)).toBe(original);
    cleanup();
  });

  it("applies a future swap to all 23 eligible planned sessions without changing completed sessions", () => {
    acceptNotice(localStorage, true, true);
    document.body.innerHTML = '<main id="main" tabindex="-1"></main><nav id="navigation"></nav><dialog id="dialog"></dialog><div id="notice"></div><strong id="storage-status"></strong>';
    const dialog = document.querySelector<HTMLDialogElement>("dialog");
    if (!dialog) throw new Error("Missing test dialog");
    dialog.showModal = vi.fn();
    dialog.close = vi.fn();
    window.history.replaceState(null, "", "/log#session/w2-1");
    const cleanup = startTrainingJournal();
    const beforeRaw = localStorage.getItem(JOURNAL_KEY);
    if (!beforeRaw) throw new Error("Missing initial journal");
    const before = JSON.parse(beforeRaw) as { sessions: { id: string; status: string; plan: { name: string }[] }[] };
    const swap = document.querySelector<HTMLButtonElement>('[data-action="swap"]');
    if (!swap) throw new Error("Missing swap action");
    swap.click();
    const future = dialog.querySelector<HTMLInputElement>('[name="scope"][value="future"]');
    const apply = dialog.querySelector<HTMLButtonElement>('button[type="submit"]');
    if (!future || !apply) throw new Error("Missing scope actions");
    future.checked = true;
    future.dispatchEvent(new Event("change", { bubbles: true }));
    apply.click();
    const after = JSON.parse(localStorage.getItem(JOURNAL_KEY) ?? "null") as typeof before;
    expect(after.sessions.filter(s => s.plan.some(m => m.name === "Back squat"))).toHaveLength(23);
    expect(after.sessions.filter(s => s.status === "Completed")).toEqual(before.sessions.filter(s => s.status === "Completed"));
    cleanup();
  });
});