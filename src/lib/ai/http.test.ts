// @vitest-environment node
import { describe, expect, it } from "vitest";
import { getClientIdentity, sessionCookieHeader } from "./http";

function requestWith(headers: Record<string, string>): Request {
  return new Request("http://localhost/api/ai/chat", { method: "POST", headers });
}

describe("getClientIdentity", () => {
  it("prefers the session cookie", () => {
    const identity = getClientIdentity(requestWith({ cookie: "other=1; siq_sid=abc-123; more=2" }));
    expect(identity.key).toBe("sid:abc-123");
    expect(identity.newSessionId).toBeNull();
  });

  it("falls back to the first forwarded IP and issues a session id", () => {
    const identity = getClientIdentity(requestWith({ "x-forwarded-for": "203.0.113.9, 10.0.0.1" }));
    expect(identity.key).toBe("ip:203.0.113.9");
    expect(identity.newSessionId).not.toBeNull();
  });

  it("degrades to a shared anonymous key without any identity", () => {
    const identity = getClientIdentity(requestWith({}));
    expect(identity.key).toBe("anon");
    expect(identity.newSessionId).not.toBeNull();
  });
});

describe("sessionCookieHeader", () => {
  it("is httpOnly and lax", () => {
    const header = sessionCookieHeader("abc");
    expect(header).toContain("siq_sid=abc");
    expect(header).toContain("HttpOnly");
    expect(header).toContain("SameSite=Lax");
    expect(header).toContain("Path=/");
  });
});

describe("enforceAiRateLimit", () => {
  it("returns a 429 with Retry-After once the session budget is spent", async () => {
    const { enforceAiRateLimit } = await import("./http");
    const request = () => requestWith({ cookie: "siq_sid=limit-test-http" });
    let denied = null;
    for (let i = 0; i < 11; i++) {
      const result = enforceAiRateLimit(request());
      if (result.denied) {
        denied = result.denied;
        break;
      }
    }
    expect(denied).not.toBeNull();
    expect(denied?.status).toBe(429);
    expect(denied?.headers.get("Retry-After")).not.toBeNull();
  });
});
