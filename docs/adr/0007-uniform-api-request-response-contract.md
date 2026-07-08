# ADR 0007 — One request/response contract for every route and every async UI

**Status:** Accepted

## Context

Each API route had independently copied the same body-handling block: `try { await request.json() } catch { 400 invalid-json }`, then `schema.safeParse` → `400 invalid-body`, plus its own inline `429` shape. Each client form had its own `fetch` + `try/catch` + status branching. Copied error handling drifts: one route returns a different error key, one form forgets the 429 branch, and the failure surface becomes inconsistent and hard to test.

## Decision

Define the contract once, on both sides of the wire:

- **Server (`src/lib/api/request.ts`):** `readJsonBody(request, schema)` returns a discriminated `{ ok: true, data } | { ok: false, error: NextResponse }`, collapsing unparseable JSON and schema violations into the single `invalid-json` / `invalid-body` shape. `jsonError(code, status)` and `rateLimited(retryAfterSeconds)` give every error body and every `429` (AI, login-per-IP, login-per-account) one form.
- **Client (`src/lib/api/client.ts`):** `postJson`/`getJson` return a discriminated `ApiResult<T>` — parsed data on success, or `{ status, retryAfterSeconds }` on any HTTP/network failure — so each form maps outcomes to localized copy instead of re-implementing fetch plumbing.

## Consequences

- **Uniform failure surface:** every route fails the same way; every form handles success / HTTP error / throttle / network drop identically. Verified by the RBAC-matrix and rate-limit e2e tests, which assert identical bodies.
- **Routes and forms shrank** to their actual logic; the streaming concierge (SSE) and the telemetry transport (zod-validated) deliberately keep bespoke fetch code because they read streams, not JSON envelopes.
- **Cost:** two small shared modules and the discipline of routing all new endpoints/forms through them.
