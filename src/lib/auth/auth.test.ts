// @vitest-environment node
import { SignJWT } from "jose";
import { describe, expect, it } from "vitest";
import { env } from "@/lib/env";
import { decideAccess } from "./access";
import { createSessionToken, verifySessionToken } from "./session";
import { verifyCredentials } from "./users";

describe("verifyCredentials", () => {
  it("accepts the documented staff demo credentials", async () => {
    const user = await verifyCredentials("ops@stadiumiq.demo", "WorldCup2026!");
    expect(user?.role).toBe("staff");
  });

  it("accepts the documented volunteer demo credentials", async () => {
    const user = await verifyCredentials("volunteer@stadiumiq.demo", "GateC2026!");
    expect(user?.role).toBe("volunteer");
    expect(user?.post).toBe("gate-c");
  });

  it("rejects a wrong password and an unknown email identically (no enumeration)", async () => {
    expect(await verifyCredentials("ops@stadiumiq.demo", "wrong-password")).toBeNull();
    expect(await verifyCredentials("nobody@example.com", "WorldCup2026!")).toBeNull();
  });

  it("is case-insensitive on email", async () => {
    const user = await verifyCredentials("OPS@stadiumiq.demo", "WorldCup2026!");
    expect(user?.role).toBe("staff");
  });
});

describe("session tokens", () => {
  it("round-trips a signed session", async () => {
    const token = await createSessionToken({
      email: "ops@stadiumiq.demo",
      role: "staff",
      name: "Marcus",
    });
    const session = await verifySessionToken(token);
    expect(session).toMatchObject({ email: "ops@stadiumiq.demo", role: "staff", name: "Marcus" });
  });

  it("rejects tampered tokens", async () => {
    const token = await createSessionToken({ email: "a@b.c", role: "staff", name: "X" });
    expect(await verifySessionToken(`${token}x`)).toBeNull();
    expect(await verifySessionToken("garbage")).toBeNull();
  });

  it("rejects expired tokens", async () => {
    const token = await createSessionToken(
      { email: "a@b.c", role: "staff", name: "X" },
      { expiresInSeconds: -10 },
    );
    expect(await verifySessionToken(token)).toBeNull();
  });
});

describe("decideAccess (RBAC matrix)", () => {
  it("keeps fan surfaces open", () => {
    expect(decideAccess("/", null)).toBe("allow");
    expect(decideAccess("/assistant", null)).toBe("allow");
  });

  it("sends anonymous users to login for ops pages", () => {
    expect(decideAccess("/ops", null)).toBe("login-redirect");
    expect(decideAccess("/ops/incidents", null)).toBe("login-redirect");
  });

  it("forbids non-staff roles on ops surfaces and APIs", () => {
    expect(decideAccess("/ops", "volunteer")).toBe("forbidden");
    expect(decideAccess("/api/ai/ask-ops", "volunteer")).toBe("forbidden");
    expect(decideAccess("/api/ai/announce", "volunteer")).toBe("forbidden");
    expect(decideAccess("/api/ai/handover", "volunteer")).toBe("forbidden");
  });

  it("allows staff everywhere protected", () => {
    expect(decideAccess("/ops", "staff")).toBe("allow");
    expect(decideAccess("/ops/announcements", "staff")).toBe("allow");
    expect(decideAccess("/volunteer", "staff")).toBe("allow");
    expect(decideAccess("/api/ai/triage", "staff")).toBe("allow");
  });

  it("scopes volunteers to the hub and incident reporting", () => {
    expect(decideAccess("/volunteer", "volunteer")).toBe("allow");
    expect(decideAccess("/api/ai/triage", "volunteer")).toBe("allow");
    expect(decideAccess("/api/incidents", "volunteer")).toBe("allow");
  });

  it("requires a session for protected APIs (401 shape)", () => {
    expect(decideAccess("/api/ai/triage", null)).toBe("login-redirect");
    expect(decideAccess("/api/ai/ask-ops", null)).toBe("login-redirect");
  });
});

describe("requireRole (route-level guard)", () => {
  async function requestWithSession(role: "staff" | "volunteer" | null): Promise<Request> {
    const headers = new Headers();
    if (role !== null) {
      const token = await createSessionToken({ email: "x@y.z", role, name: "T" });
      headers.set("cookie", `siq_session=${token}`);
    }
    return new Request("http://localhost/api/ai/ask-ops", { method: "POST", headers });
  }

  it("passes a matching role through with the session", async () => {
    const { requireRole } = await import("./guard");
    const result = await requireRole(await requestWithSession("staff"), ["staff"]);
    expect(result.denied).toBeNull();
    expect(result.session?.role).toBe("staff");
  });

  it("returns 401 without a session and 403 for the wrong role", async () => {
    const { requireRole } = await import("./guard");
    const anonymous = await requireRole(await requestWithSession(null), ["staff"]);
    expect(anonymous.denied?.status).toBe(401);

    const wrongRole = await requireRole(await requestWithSession("volunteer"), ["staff"]);
    expect(wrongRole.denied?.status).toBe(403);
  });
});

describe("session cookie attributes", () => {
  it("sets httpOnly lax with an expiry, and clears with Max-Age=0", async () => {
    const { sessionCookie, clearSessionCookie } = await import("./session");
    const cookie = sessionCookie("tok");
    expect(cookie).toContain("siq_session=tok");
    expect(cookie).toContain("HttpOnly");
    expect(cookie).toContain("SameSite=Lax");
    expect(cookie).toContain("Max-Age=28800");
    expect(clearSessionCookie()).toContain("Max-Age=0");
  });
});

describe("session token claims pinning", () => {
  const forge = async (claims: { iss?: string; aud?: string }) => {
    const now = Math.floor(Date.now() / 1000);
    let jwt = new SignJWT({ role: "staff", name: "Mallory", post: null })
      .setProtectedHeader({ alg: "HS256" })
      .setSubject("ops@stadiumiq.demo")
      .setIssuedAt(now)
      .setExpirationTime(now + 3600);
    if (claims.iss !== undefined) jwt = jwt.setIssuer(claims.iss);
    if (claims.aud !== undefined) jwt = jwt.setAudience(claims.aud);
    return jwt.sign(new TextEncoder().encode(env.authSecret));
  };

  it("rejects a token signed with our key but a foreign issuer", async () => {
    const token = await forge({ iss: "evil-corp", aud: "stadiumiq-web" });
    expect(await verifySessionToken(token)).toBeNull();
  });

  it("rejects a token with the wrong audience", async () => {
    const token = await forge({ iss: "stadiumiq", aud: "other-app" });
    expect(await verifySessionToken(token)).toBeNull();
  });

  it("rejects a token missing issuer/audience entirely", async () => {
    const token = await forge({});
    expect(await verifySessionToken(token)).toBeNull();
  });

  it("rejects a valid signature carrying an unknown role", async () => {
    const now = Math.floor(Date.now() / 1000);
    const token = await new SignJWT({ role: "superadmin", name: "Mallory", post: null })
      .setProtectedHeader({ alg: "HS256" })
      .setSubject("ops@stadiumiq.demo")
      .setIssuer("stadiumiq")
      .setAudience("stadiumiq-web")
      .setIssuedAt(now)
      .setExpirationTime(now + 3600)
      .sign(new TextEncoder().encode(env.authSecret));
    expect(await verifySessionToken(token)).toBeNull();
  });

  it("rejects a valid signature with a missing subject", async () => {
    const now = Math.floor(Date.now() / 1000);
    const token = await new SignJWT({ role: "staff", name: "Mallory", post: null })
      .setProtectedHeader({ alg: "HS256" })
      .setIssuer("stadiumiq")
      .setAudience("stadiumiq-web")
      .setIssuedAt(now)
      .setExpirationTime(now + 3600)
      .sign(new TextEncoder().encode(env.authSecret));
    expect(await verifySessionToken(token)).toBeNull();
  });

  it("still accepts the real signer (control case)", async () => {
    const token = await forge({ iss: "stadiumiq", aud: "stadiumiq-web" });
    const session = await verifySessionToken(token);
    expect(session?.role).toBe("staff");
  });
});
