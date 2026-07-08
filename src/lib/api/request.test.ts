// @vitest-environment node
import { describe, expect, it } from "vitest";
import { z } from "zod";
import { jsonError, rateLimited, readJsonBody } from "./request";

const schema = z.strictObject({ name: z.string().min(1) });

function jsonRequest(body: unknown): Request {
  return new Request("http://test/api", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
}

describe("jsonError", () => {
  it("emits a machine-readable code and the given status", async () => {
    const response = jsonError("nope", 418);
    expect(response.status).toBe(418);
    expect(await response.json()).toEqual({ error: "nope" });
  });
});

describe("rateLimited", () => {
  it("is a 429 with a matching Retry-After header and body", async () => {
    const response = rateLimited(42);
    expect(response.status).toBe(429);
    expect(response.headers.get("Retry-After")).toBe("42");
    expect(await response.json()).toEqual({ error: "rate-limited", retryAfterSeconds: 42 });
  });
});

describe("readJsonBody", () => {
  it("returns typed data for a valid body", async () => {
    const result = await readJsonBody(jsonRequest({ name: "ok" }), schema);
    expect(result.ok).toBe(true);
    if (result.ok) expect(result.data.name).toBe("ok");
  });

  it("rejects unparseable JSON with invalid-json", async () => {
    const bad = new Request("http://test/api", { method: "POST", body: "{not json" });
    const result = await readJsonBody(bad, schema);
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.error.status).toBe(400);
      expect(await result.error.json()).toEqual({ error: "invalid-json" });
    }
  });

  it("rejects a schema violation with invalid-body", async () => {
    const result = await readJsonBody(jsonRequest({ name: "" }), schema);
    expect(result.ok).toBe(false);
    if (!result.ok) expect(await result.error.json()).toEqual({ error: "invalid-body" });
  });

  it("rejects unknown keys (strictObject)", async () => {
    const result = await readJsonBody(jsonRequest({ name: "ok", extra: 1 }), schema);
    expect(result.ok).toBe(false);
  });
});
