# ADR 0005 — RBAC enforced in both the edge proxy and every route

**Status:** Accepted

## Context

Ops and Volunteer surfaces (and their APIs) are role-gated. Hiding UI is not access control. Middleware alone can be bypassed by misconfiguration (matcher gaps, future refactors); route-only checks are easy to forget on a new endpoint.

## Decision

Enforce RBAC in **two places from one source of truth**: a single pure decision table (`src/lib/auth/access.ts`, returning `allow | login-redirect | forbidden`) is consumed by the edge proxy (`src/proxy.ts`, first line — pages redirect to `/login`, APIs get 401/403) **and** by a per-route `requireRole` guard (`src/lib/auth/guard.ts`) inside each protected handler.

## Consequences

- **Defense in depth:** a matcher gap or a new route added without a guard is still caught by the other layer.
- **No drift:** both layers call the same function, so the policy is defined once; the matrix is unit-tested and the 401/403 behavior is e2e-tested (anonymous → redirect/401, wrong role → 403).
- **Cost:** a guard call at the top of each protected route (a few lines) — a small, explicit price for not relying on middleware alone.
