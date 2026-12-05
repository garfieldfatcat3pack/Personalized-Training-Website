import { describe, expect, it } from "vitest";
import { hasSavedTraining } from "../lib/journal-storage";

describe("Returning athlete detection", () => {
  it("recognizes existing records using the unchanged journal key", () => {
    const storage = { getItem: (key: string) => key === "training-program-demo-browser-v1" ? JSON.stringify({ version: 1, sessions: Array.from({ length: 72 }, () => ({})) }) : null };
    expect(hasSavedTraining(storage)).toBe(true);
  });
  it("does not detect saved training in an empty browser", () => {
    expect(hasSavedTraining({ getItem: () => null })).toBe(false);
  });
  it("handles corrupt or unavailable storage without altering it", () => {
    expect(hasSavedTraining({ getItem: () => "broken" })).toBe(false);
    expect(hasSavedTraining({ getItem: () => { throw new Error("Unavailable"); } })).toBe(false);
  });
});