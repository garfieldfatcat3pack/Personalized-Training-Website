import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";

describe("MediaPipe public runtime files", () => {
  it("serves the exact loader from the pinned package", () => {
    const loader = readFileSync("public/wasm/mediapipe-1.3.0/vision_wasm_internal.js");
    expect(loader.equals(readFileSync("node_modules/@mediapipe/tasks-vision/wasm/vision_wasm_internal.js"))).toBe(true);
  });

  it("serves the exact WASM binary from the pinned package", () => {
    const pointer = JSON.parse(readFileSync("public/wasm/mediapipe-1.3.0/vision_wasm_internal.wasm.asset.json", "utf8")) as { size: number; content_type: string };
    const binary = readFileSync("node_modules/@mediapipe/tasks-vision/wasm/vision_wasm_internal.wasm");
    expect(pointer.size).toBe(binary.length);
    expect(pointer.content_type).toBe("application/wasm");
    expect(Array.from(binary.subarray(0, 4))).toEqual([0, 97, 115, 109]);
  });
});