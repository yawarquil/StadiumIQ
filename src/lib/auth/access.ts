import { type Role } from "./users";

/**
 * The RBAC decision table — one pure function used by BOTH the edge
 * middleware and the per-route guards, so page and API enforcement can
 * never drift apart. Unit-tested as a matrix in auth.test.ts.
 */

/** Outcome of an RBAC check: allow, redirect to login, or forbid. */
export type AccessDecision = "allow" | "login-redirect" | "forbidden";

interface Rule {
  readonly test: (pathname: string) => boolean;
  readonly roles: readonly Role[];
}

const RULES: readonly Rule[] = [
  {
    test: (path) => path === "/volunteer" || path.startsWith("/volunteer/"),
    roles: ["volunteer", "staff"],
  },
  { test: (path) => path === "/ops" || path.startsWith("/ops/"), roles: ["staff"] },
  { test: (path) => path === "/api/ai/triage", roles: ["volunteer", "staff"] },
  { test: (path) => path === "/api/incidents", roles: ["volunteer", "staff"] },
  { test: (path) => path === "/api/ai/ask-ops", roles: ["staff"] },
  { test: (path) => path === "/api/ai/handover", roles: ["staff"] },
  { test: (path) => path === "/api/ai/announce", roles: ["staff"] },
  { test: (path) => path === "/api/announcements/broadcast", roles: ["staff"] },
];

/** Decide access for a path given the (verified) session role, if any. */
export function decideAccess(pathname: string, role: Role | null): AccessDecision {
  const rule = RULES.find((candidate) => candidate.test(pathname));
  if (!rule) return "allow";
  if (role === null) return "login-redirect";
  return rule.roles.includes(role) ? "allow" : "forbidden";
}
