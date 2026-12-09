import { describe, expect, it } from "vitest";
import { REPORT_LIFTS, compareMonth, largestGap } from "../lib/sample-report";

const lift = (id: string) => REPORT_LIFTS.find(l => l.id === id)!.sessions;
describe("sample monthly report", () => {
  it("compares load at the same rep count with the first comparable session", () => {
    expect(compareMonth(lift("bench"), "2026-12").takeaway).toBe("135 lb × 5 to 145 lb × 5. Up 10 lb at five reps.");
    expect(compareMonth(lift("bench"), "2026-12").vsPrevious).toBe("Previous month: 140 lb × 5.");
  });
  it("compares reps at the same load", () => {
    expect(compareMonth(lift("pushup"), "2026-12").takeaway).toBe("12 reps to 15 reps at bodyweight. Up 3 reps at the same load.");
  });
  it("shows a baseline for a first session", () => {
    expect(compareMonth(lift("paused-bench"), "2026-12").takeaway).toBe("Baseline established.");
  });
  it("counts sessions completed in the month", () => {
    expect(compareMonth(lift("bench"), "2026-10").sessions).toBe(2);
  });
  it("skips hidden samples when measuring the gap", () => {
    expect(largestGap([[0, 0], null, [3, 4]], [[0, 0], [50, 50], [0, 0]])).toEqual({ offset: 5, at: 1 });
  });
});
