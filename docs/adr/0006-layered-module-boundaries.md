# ADR 0006 — Strict, acyclic module boundaries (app → features → components → lib)

**Status:** Accepted

## Context

The app grew three surfaces (fan, ops, volunteer) whose UI features started importing each other directly — the ops dashboard reached into `crowd`, the volunteer hub into `incidents`, the fan shell into `announcements`, and almost every feature into the i18n provider and the telemetry store, which happened to live under `features/`. Feature-to-feature imports make features impossible to reason about or move in isolation and invite dependency cycles.

## Decision

Enforce a single downward dependency rule with four layers:

- **`lib/`** — pure, framework-free domain core (simulation, nav, i18n data, AI logic, pure geometry). Depends on nothing above it.
- **`components/`** — shared client foundation and reusable UI: design-system widgets **plus** the cross-cutting providers/stores (`i18n/LocaleProvider`, `telemetry/store`+`transport`) and any component used by more than one feature (`IncidentForm`, `FanAnnouncements`). May import `lib/` only.
- **`features/`** — one folder per feature. May import `lib/` and `components/`, **never a sibling feature**.
- **`app/`** — routing and composition (pages, layouts, `AppProviders`). Composes features; nothing imports it.

Concretely this meant: moving the i18n provider and telemetry store/transport out of `features/` into `components/`; extracting pure `mapGeometry`/`heatScale` to `lib/`; merging the ops-only `crowd` cluster into `features/ops/crowd/`; promoting the twice-used `IncidentForm`/`FanAnnouncements` to `components/`; and moving `AppProviders` to `app/`.

## Consequences

- **Zero cross-feature imports** (verified by grep in the audit and easy to lint). A feature can be read, tested, or deleted without chasing siblings.
- **Acyclic by construction:** the layering forbids the cycles that feature-to-feature edges create.
- **`components/` holds some domain-flavored widgets** (e.g. `IncidentForm`), not just generic UI. Accepted: "shared across features" is a more useful admission rule than "visually generic," and it keeps the boundary bright-line.
- **Cost:** a one-time relocation with wide (mechanical) import churn; guarded by `tsc`, ESLint and the full test suite.
