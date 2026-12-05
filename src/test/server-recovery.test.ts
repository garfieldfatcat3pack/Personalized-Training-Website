import { afterEach, describe, expect, it, vi } from "vitest";
const { fetchHandler } = vi.hoisted(() => ({ fetchHandler: vi.fn() }));
vi.mock("@tanstack/react-start/server-entry", () => ({ default: { fetch: fetchHandler } }));
import server from "../server";

afterEach(() => { vi.restoreAllMocks(); fetchHandler.mockReset(); });
describe("Server recovery without private diagnostics", () => {
  it("handles a thrown failure without leaking its private message", async () => {
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    fetchHandler.mockRejectedValue(new Error("PRIVATE training note"));
    const response = await server.fetch(new Request("https://journal.test/"), {}, {});
    expect(response.status).toBe(500);
    expect(await response.text()).not.toContain("PRIVATE training note");
    expect(log.mock.calls).toEqual([["Training Journal could not serve this page."]]);
  });
  it("recovers a framework-swallowed failure without logging the response body", async () => {
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    fetchHandler.mockResolvedValue(new Response(JSON.stringify({ unhandled: true, message: "HTTPError", private: "PRIVATE body" }), { status: 500, headers: { "content-type": "application/json" } }));
    const response = await server.fetch(new Request("https://journal.test/"), {}, {});
    expect(response.headers.get("content-type")).toBe("text/html; charset=utf-8");
    expect(await response.text()).not.toContain("PRIVATE body");
    expect(log.mock.calls).toEqual([["Training Journal could not serve this page."]]);
  });
  it("leaves successful responses unchanged", async () => {
    const expected = new Response("normal page");
    fetchHandler.mockResolvedValue(expected);
    expect(await server.fetch(new Request("https://journal.test/"), {}, {})).toBe(expected);
  });
});