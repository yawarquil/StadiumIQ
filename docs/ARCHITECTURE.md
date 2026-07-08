# Architecture

StadiumIQ is one Next.js (App Router) application with a strict separation between a **pure, framework-free domain core** and the **framework surfaces** (route handlers + React) that deliver it.

## Layers

```
src/
  lib/            ← pure TypeScript, zero framework imports, unit-tested to 95%+
    simulation/     seeded engine, timeline, queue math, stadium model
    nav/            weighted zone graph + congestion-aware A*, direction builder
    ai/             LLMProvider interface, Mock + Gemini, guards, cache, tools,
                    triage, askOps, handover, announce, commentary, knowledge/
    i18n/           six locale dictionaries + runtime + place-name helpers
    telemetry/      snapshot schema (zod) + zod-free types + server hub
    auth/           sessions (jose), users (bcrypt), RBAC decision table, guard
    rateLimit.ts    token-bucket limiter
    env.ts          the ONLY reader of process.env (zod-parsed)
  app/            ← route handlers (server) + pages; the framework boundary
    (fan)/ ops/ volunteer/ login/ api/
  features/       ← React feature folders (client); one folder per domain area
  components/     ← shared UI only
  proxy.ts        ← edge RBAC (Next 16 proxy convention)
```

The dependency rule is one-directional: `app/` and `features/` may import from `lib/`; `lib/` never imports from them. This is what lets the domain core hit 95%+ coverage as plain functions and keeps the simulation, queue math, routing, and AI guards testable without a browser or a server.

## Data flow: telemetry

1. **One simulation per server process.** `lib/telemetry/host.ts` holds a single seeded engine instance, advances it one simulated minute every 3s, and keeps a rolling ~2-hour history for the handover briefing.
2. **Delivery.** `/api/telemetry/stream` is a Server-Sent Events route with a 15s heartbeat; it emits the current snapshot on connect, then one event per tick, and merges in any broadcast announcements. `/api/telemetry/snapshot` is the polling fallback.
3. **One client connection.** `features/telemetry/transport.ts` opens a single `EventSource` (exponential-backoff reconnect; after repeated failures it starts a parallel 5s poll), validates every payload against the zod schema, and feeds the Zustand store.
4. **Selective reactivity.** The store derives alerts (80% enter / 75% resolve hysteresis, session-persisted acknowledgements) and exposes per-zone selectors so a tick repaints only changed zones.

The **finale demo** swaps step 1–3 for a client-side accelerated run of the _same_ engine feeding the _same_ store action, so every surface behaves identically — it's the transport that changes, not the app.

## Data flow: GenAI

Every AI feature talks to one `LLMProvider` interface (`chat`, `generateStructured`, `stream`). Two implementations satisfy it: the deterministic network-free **MockProvider** (default, and the target of all tests) and the server-only **GeminiProvider**. Selection is the zero-config rule: no `GEMINI_API_KEY` → mock mode + banner.

A request flows: **route** → rate-limit → zod body validation → `sanitizeUserText` → injection/probe guards (refuse before any provider) → cache lookup → provider (`stream`/`generateStructured`) under a 15s timeout + single retry → for structured tasks, zod-validate the output and fall back to the deterministic rules engine on failure. Live data reaches the model only through the code-enforced tool allowlist.

## Auth & RBAC

Sessions are HS256 JWTs (`jose`) in an httpOnly cookie. Access control is a single pure decision table (`lib/auth/access.ts`) consumed by **both** the edge proxy (first line) and per-route `requireRole` guards (defense in depth) — they cannot drift because they share the function.

## Error handling

The AI layer uses a uniform `Result<T>` type (`{ ok: true, value } | { ok: false, error }`) with typed error codes — no thrown control flow across the provider boundary. UI surfaces render loading / empty / error states explicitly; raw provider errors never reach users (they map to localized fallback copy).

## Key decisions

Recorded as ADRs in [`docs/adr/`](adr/): seeded simulation over live APIs, SSE over WebSockets, mock-first LLM provider, SVG map over canvas, RBAC enforced in both middleware and routes, layered module boundaries (app → features → components → lib), a uniform API request/response contract, zod as the single validation seam, and the parity-tested i18n key-tree.
