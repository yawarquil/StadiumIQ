// @vitest-environment node
import { describe, expect, it } from "vitest";
import { z } from "zod";
import { createSessionToken, sessionCookie } from "@/lib/auth/session";
import { admitAiRequest, aiJsonResponse, getClientIdentity, sessionCookieHeader } from "./http";

function requestWith(headers: Record<string, string>): Request {
  return new Request("http://localhost/api/ai/chat", { method: "POST", headers });
}

function postJson(headers: Record<string, string>, body: unknown): Request {
  return new Request("http://localhost/api/ai/announce", {
    method: "POST",
    headers: { "content-type": "application/json", ...headers },
    body: JSON.stringify(body),
  });
}

/** Signed session cookie ("name=value" pair) for the given demo role. */
async function roleCookie(role: "staff" | "volunteer"): Promise<string> {
  const email = role === "staff" ? "ops@stadiumiq.demo" : "volunteer@stadiumiq.demo";
  const token = await createSessionToken({ email, role, name: "Test" });
  return sessionCookie(token).split(";")[0] ?? "";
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

describe("admitAiRequest", () => {
  const textSchema = z.strictObject({ text: z.string().min(1) });

  it("denies unauthenticated requests with 401", async () => {
    const gate = await admitAiRequest(postJson({}, { text: "hi" }), ["staff"], textSchema);
    expect(gate.denied?.status).toBe(401);
  });

  it("denies the wrong role with 403", async () => {
    const cookie = await roleCookie("volunteer");
    const gate = await admitAiRequest(postJson({ cookie }, { text: "hi" }), ["staff"], textSchema);
    expect(gate.denied?.status).toBe(403);
  });

  it("denies an invalid body with 400 after the role check", async () => {
    const cookie = await roleCookie("staff");
    const gate = await admitAiRequest(postJson({ cookie }, { wrong: 1 }), ["staff"], textSchema);
    expect(gate.denied?.status).toBe(400);
  });

  it("admits a valid request with body, rate identity and session attached", async () => {
    const cookie = `${await roleCookie("staff")}; siq_sid=admit-happy-path`;
    const gate = await admitAiRequest(
      postJson({ cookie }, { text: "hello" }),
      ["staff"],
      textSchema,
    );
    expect(gate.denied).toBeNull();
    if (gate.denied === null) {
      expect(gate.data.text).toBe("hello");
      expect(gate.identity.key).toBe("sid:admit-happy-path");
      expect(gate.session.role).toBe("staff");
    }
  });

  it("returns 429 once the session budget is spent", async () => {
    const cookie = `${await roleCookie("staff")}; siq_sid=limit-admit-test`;
    let denied: Response | null = null;
    for (let i = 0; i < 11; i++) {
      const gate = await admitAiRequest(
        postJson({ cookie }, { text: "hi" }),
        ["staff"],
        textSchema,
      );
      if (gate.denied) {
        denied = gate.denied;
        break;
      }
    }
    expect(denied).not.toBeNull();
    expect(denied?.status).toBe(429);
  });
});

describe("aiJsonResponse", () => {
  it("issues the anonymous session cookie when one was minted", async () => {
    const response = aiJsonResponse({ key: "anon", newSessionId: "fresh-id" }, { ok: true });
    expect(response.status).toBe(200);
    expect(response.headers.get("Set-Cookie")).toContain("siq_sid=fresh-id");
    expect(await response.text()).toBe(JSON.stringify({ ok: true }));
  });

  it("sets no cookie for an existing session and honors the status override", () => {
    const response = aiJsonResponse(
      { key: "sid:abc", newSessionId: null },
      { ok: true },
      { status: 201 },
    );
    expect(response.status).toBe(201);
    expect(response.headers.get("Set-Cookie")).toBeNull();
  });
});
