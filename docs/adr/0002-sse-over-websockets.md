# ADR 0002 — Server-Sent Events over WebSockets

**Status:** Accepted

## Context

Telemetry flows one way — server → all clients — updating every 3s. We need a single shared connection, auto-reconnect, and a graceful fallback, on Next.js route handlers.

## Decision

Use **Server-Sent Events** (a streaming `Response` from `/api/telemetry/stream`) rather than WebSockets. One `EventSource` per client, an app-wide shared subscription to a single server-side simulation hub, a 15s heartbeat, exponential-backoff reconnect, and a 5s polling fallback (`/api/telemetry/snapshot`) when SSE is unavailable.

## Consequences

- **Simpler & native:** SSE is plain HTTP — no upgrade handshake, no extra server, native browser reconnection, works cleanly inside a Next route handler and through proxies.
- **Right-shaped:** the data is unidirectional broadcast; WebSockets' bidirectional channel would be unused complexity. Client→server actions (chat, incidents, broadcasts) are ordinary POSTs.
- **Fallback built in:** the polling endpoint reuses the same snapshot serializer, so a client behind an SSE-hostile proxy still updates.
- **Cost:** no server→client push for user-specific events, which we don't need; broadcasts ride the shared stream.
