# ADR 0001 — Seeded deterministic simulation over live APIs

**Status:** Accepted

## Context

StadiumIQ needs realistic, continuously-changing operational telemetry: crowd density, gate queues, a match timeline, incidents. Real FIFA/stadium feeds don't exist for us, and even a recorded dataset would be a fixed replay. We also must never claim live data, and CI must run without external services.

## Decision

Build the telemetry as a **pure, seeded deterministic simulation** (`src/lib/simulation/`): a mulberry32 PRNG threaded through a side-effect-free `tick(state) → state`, driving zone occupancy (bounded random walks toward a scripted match-day timeline), gate queues (time-varying arrivals vs per-gate throughput), and a match event script. Public API: `createInitialState(seed)`, `tick`, and read selectors. Everything is labeled "Simulated telemetry · seed 2026" on-screen.

## Consequences

- **Deterministic:** same seed → byte-identical sequence (asserted in tests), so the finale demo and every e2e journey are reproducible.
- **Honest:** no data source to misrepresent; the label is always true.
- **Testable:** the core is pure functions — capacity bounds, monotonic waits, and timeline phases are unit-tested to 100% lines.
- **Cost:** hand-authoring believable curves and a match script (vs. free "real" data), accepted as the price of realism + honesty + determinism.
