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
});