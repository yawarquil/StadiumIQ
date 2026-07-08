# ADR 0008 — zod as the single validation seam at every trust boundary

**Status:** Accepted

## Context

Untrusted or fallible data enters the app at several distinct boundaries: process environment variables, HTTP request bodies, LLM structured output, and telemetry frames arriving over SSE. Hand-written checks at each boundary drift, miss cases (extra keys, wrong types), and scatter the definition of "valid" across the codebase.

## Decision

Use zod as the one validation library, applied at **every** boundary, and never trust unvalidated data past it:

- **Env:** parsed once in `src/lib/env.ts` (the only place `process.env` is read; enforced by an ESLint `no-restricted-properties` rule).
- **API bodies:** every route validates with a `z.strictObject` (unknown keys rejected) via `readJsonBody`.
- **LLM output:** every Gemini structured response is `safeParse`d; on any failure the deterministic rule engine's output is used, so the app never acts on malformed model output.
- **SSE frames:** the telemetry transport validates each snapshot against `telemetrySnapshotSchema` before it reaches the store.

Types are derived from schemas with `z.infer`, so the runtime guard and the static type can never disagree.

## Consequences

- **One definition of valid** per boundary, co-located with the type it produces.
- **Fail-safe by default:** invalid input becomes a typed 400, a fallback, or a dropped frame — never an exception deep in business logic or a corrupt render.
- **Bundle cost:** zod ships to the client (~63 KB gzipped) because the client validates SSE frames; accepted and documented in PERFORMANCE.md, with the zod-free `telemetry/types.ts` split so type-only importers don't pull it in.
