import { describe, expect, it } from "vitest";
import { createRequire } from "node:module";
import { existsSync } from "node:fs";

const resolve = createRequire(import.meta.url).resolve;

describe("MediaPipe runtime asset imports", () => {
  it("resolves the exported loader file", () => {
    const loader = resolve("@mediapipe/tasks-vision/vision_wasm_internal.js");
    expect(loader).toMatch(/vision_wasm_internal\.js$/);
    expect(existsSync(loader)).toBe(true);
  });

  it("resolves the exported WASM binary file", () => {
    const binary = resolve("@mediapipe/tasks-vision/vision_wasm_internal.wasm");
    expect(binary).toMatch(/vision_wasm_internal\.wasm$/);
    expect(existsSync(binary)).toBe(true);
  });
});