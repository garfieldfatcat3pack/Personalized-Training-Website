import { describe, expect, it } from "vitest";
import { TERMS_RULES } from "../lib/terms-rules";

describe("Owner-requested Terms limits", () => {
  it("sets the liability floor to US$100", () => {
    expect(TERMS_RULES.liabilityFloorUsd).toBe(100);
  });
  it("uses payments from the previous 12 months", () => {
    expect(TERMS_RULES.liabilityLookbackMonths).toBe(12);
  });
  it("allows 30 days for informal dispute resolution", () => {
    expect(TERMS_RULES.informalResolutionDays).toBe(30);
  });
});