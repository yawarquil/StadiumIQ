// @vitest-environment node
import { afterEach, describe, expect, it, vi } from "vitest";
import { getJson, postJson } from "./client";

function mockFetch(response: Response): void {
  vi.stubGlobal("fetch", vi.fn().mockResolvedValue(response));
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("postJson", () => {
  it("returns parsed data on a 2xx", async () => {
    mockFetch(new Response(JSON.stringify({ role: "staff" }), { status: 200 }));
    const result = await postJson<{ role: string }>("/api/x", { a: 1 });
    expect(result).toEqual({ ok: true, data: { role: "staff" } });
  });

  it("surfaces status and Retry-After on a 429", async () => {
    mockFetch(new Response("{}", { status: 429, headers: { "Retry-After": "12" } }));
    const result = await postJson("/api/x", {});
    expect(result).toEqual({ ok: false, status: 429, retryAfterSeconds: 12 });
  });

  it("reports a non-throttle HTTP error with a null retry", async () => {
    mockFetch(new Response("{}", { status: 401 }));
    const result = await postJson("/api/x", {});
    expect(result).toEqual({ ok: false, status: 401, retryAfterSeconds: null });
  });

  it("maps a network failure to status 0", async () => {
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("offline")));
    const result = await postJson("/api/x", {});
    expect(result).toEqual({ ok: false, status: 0, retryAfterSeconds: null });
  });

  it("ignores a non-numeric Retry-After", async () => {
    mockFetch(new Response("{}", { status: 429, headers: { "Retry-After": "soon" } }));
    const result = await postJson("/api/x", {});
    expect(result).toEqual({ ok: false, status: 429, retryAfterSeconds: null });
  });
});

describe("getJson", () => {
  it("returns parsed data on success", async () => {
    mockFetch(new Response(JSON.stringify({ items: [1, 2] }), { status: 200 }));
    const result = await getJson<{ items: number[] }>("/api/y");
    expect(result).toEqual({ ok: true, data: { items: [1, 2] } });
  });

  it("reports failure status", async () => {
    mockFetch(new Response("{}", { status: 500 }));
    const result = await getJson("/api/y");
    expect(result).toEqual({ ok: false, status: 500, retryAfterSeconds: null });
  });
});
