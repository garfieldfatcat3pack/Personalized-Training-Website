import { describe, expect, it, vi } from "vitest";
import { consumeLastCapturedError, describeError, installDataFreeErrorLogging, SERVER_ERROR_NOTICE } from "../lib/error-capture";

describe("Data-free server diagnostics", () => {
  it("never emits error messages, stacks, causes, strings or objects", () => {
    const output = vi.fn();
    const logger = { error: output };
    const restore = installDataFreeErrorLogging(logger);
    const privateError = new Error("PRIVATE training note 47.5 kg", { cause: new Error("PRIVATE cause") });
    logger.error(privateError, "PRIVATE string", { note: "PRIVATE object" });
    expect(output.mock.calls).toEqual([["Training Journal could not serve this page."]]);
    expect(consumeLastCapturedError()).toBe(SERVER_ERROR_NOTICE);
    expect(consumeLastCapturedError()).toBeUndefined();
    restore();
  });

  it("does not inspect or serialize arbitrary thrown objects", () => {
    const read = vi.fn(() => { throw new Error("Private getter must not run"); });
    const value = { get stack() { return read(); }, toJSON: read, toString: read };
    expect(describeError(value)).toBe("Training Journal could not serve this page.");
    expect(read).not.toHaveBeenCalled();
  });
});