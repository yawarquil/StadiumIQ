# StadiumIQ — the AI nerve center for FIFA World Cup 2026

> **Smart Stadiums & Tournament Operations** · One Next.js app, three role surfaces (Fan · Ops · Volunteer) · Deterministic simulated telemetry (seed 2026) · Mock-first GenAI layer that boots with **zero configuration**

![Ops Command Center — live density map, gate queues, AI mitigation alert](docs/screenshots/02-ops-dashboard.png)

**Demo context:** the FIFA World Cup 2026 Final at MetLife Stadium (capacity 82,500), July 19, 2026. Every number on screen comes from a clearly-labeled deterministic simulation — _"Simulated telemetry · seed 2026"_. StadiumIQ never claims live FIFA or stadium data.

**Live URL:** _placeholder — add deployment URL here_
**CI:** ![CI](https://github.com/OWNER/REPO/actions/workflows/ci.yml/badge.svg) _(update OWNER/REPO after pushing)_

---

## Quickstart — 3 commands, zero configuration

```bash
npm install
npm run verify   # lint → typecheck → 315 tests + coverage gates → build → secret scan
npm run dev      # http://localhost:3000
```

No environment variables are required: with none set the app boots into **offline Mock-AI mode** (a dismissible banner says so) and every test suite runs without secrets. `.env.example` documents the two optional variables (`GEMINI_API_KEY`, `AUTH_SECRET`).

**The guided tour:** open [`/?demo=finale`](http://localhost:3000/?demo=finale) (or press **Play demo scenario** on any page). The whole match day plays out in ~90 seconds: gates open → kickoff surge → **52′ Gate C hits 92%** → threshold alert + AI mitigation + a **multilingual PA broadcast** landing on fan surfaces → halftime concession spike → full-time egress wave. Every surface reacts live, unattended.

**Demo credentials** (shown on `/login`, intentional — see [SECURITY.md](./SECURITY.md)):

| Role                           | Email                      | Password        |
| ------------------------------ | -------------------------- | --------------- |
| Ops lead (staff)               | `ops@stadiumiq.demo`       | `WorldCup2026!` |
| Gate C coordinator (volunteer) | `volunteer@stadiumiq.demo` | `GateC2026!`    |

---

## Brief-track mapping

| Brief track                    | Feature                                                                                                                                                                                                                                       | Where                                                                                                                       | GenAI component                                                                                                             |
| ------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------- |
| **Dynamic crowd management**   | Live density heatmap (SVG plan, 16 zones), gate queue board (EWMA + Little's Law waits), threshold alerts with acknowledgement                                                                                                                | `src/features/crowd/`, `src/lib/simulation/`, `src/lib/telemetry/`                                                          | AI mitigation suggestions per alert (`src/lib/ai/mitigation.ts`), rendered in all six languages                             |
| **Smart indoor navigation**    | Congestion-aware A\* routing over live occupancy, find-my-seat, nearest restroom/food/first-aid/prayer, **step-free accessible toggle**, localized step-by-step directions + route on map                                                     | `src/lib/nav/`, `src/features/nav-ui/`                                                                                      | Route weights consume the same live telemetry the AI tools read; directions localize via the i18n layer                     |
| **Real-time decision support** | Incident reporting (ops + volunteer) with **AI triage** (P1–P4, category confirmation, actions, duplicate detection), **Ops Copilot** natural-language Q&A with inline charts, one-click **shift-handover briefing**                          | `src/lib/ai/triage.ts`, `src/lib/ai/askOps.ts`, `src/lib/ai/handover.ts`, `src/features/incidents/`, `src/features/askops/` | Triage + copilot + handover run on the LLM provider layer with a **code-enforced 4-tool allowlist** (`src/lib/ai/tools.ts`) |
| **Multi-language assistance**  | Streaming concierge chat grounded in an authored knowledge base; full UI in **en/es/fr/ar/pt/de** with Arabic RTL; **PA Announcement Studio**: English draft → 6 locales + tone check → broadcast lands on fan surfaces in the fan's language | `src/features/concierge/`, `src/lib/ai/knowledge/`, `src/lib/i18n/`, `src/features/announcements/`                          | Concierge chat + announcement translation via the provider layer; injection guards + refusals (`src/lib/ai/guards.ts`)      |

GenAI is load-bearing across all four tracks — concierge, triage, copilot, PA translation, match commentary and mitigation suggestions are the product, not a bolted-on chatbot.

---

## Evaluation criteria — where the evidence lives

| Criterion                       | Enforced by                                                                                                                                             | Key evidence                                                                                                                                                                                                                |
| ------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Code Quality**                | `tsc --noEmit` (strict + `noUncheckedIndexedAccess`), ESLint `strict-type-checked` at `--max-warnings 0`, Prettier                                      | `tsconfig.json`, `eslint.config.mjs` (zero `any`, `process.env` restricted to `src/lib/env.ts`), pure framework-free domain core in `src/lib/`, one-line JSDoc on every export, 9 ADRs in `docs/adr/`, conventional commits per milestone |
| **Security**                    | Middleware **and** per-route RBAC, zod `strictObject` on every API body, rate limits, security headers asserted by e2e, client-bundle secret scan in CI | [SECURITY.md](./SECURITY.md), `src/proxy.ts`, `src/lib/auth/`, `src/lib/ai/guards.ts` (+ tests both directions), `scripts/check-no-secrets.mjs`, `e2e/smoke.spec.ts` (header assertions)                                    |
| **Efficiency**                  | First-load JS budget test in CI on **all 11 routes** (≤250 KB, measured 239–248 KB), Lighthouse desktop **100** Perf                                    | [PERFORMANCE.md](./PERFORMANCE.md), `e2e/perf-measure.spec.ts`, one shared SSE connection, per-zone memoized selectors, lazy-loaded demo engine + transport, zod-free type split                                            |
| **Testing**                     | Coverage thresholds fail CI: 80% global, **95% lines** on `lib/simulation`, `lib/nav`, `lib/ai/guards.ts`                                               | [TESTING.md](./TESTING.md) — 315 unit/component tests (97.6% stmts overall on `src/lib`), 35 Playwright e2e incl. axe scans of every route                                                                                  |
| **Accessibility**               | `@axe-core/playwright` scans every route in e2e and fails CI; Lighthouse A11y **100** on audited routes                                                 | [ACCESSIBILITY.md](./ACCESSIBILITY.md) — keyboard-operable SVG map + table alternative, throttled live regions, RTL, reduced motion, 44px targets                                                                           |
| **Problem Statement Alignment** | This README's mapping table + the unattended finale demo                                                                                                | `/?demo=finale`, `docs/QA_REPORT.md` evaluation scorecard (all six criteria ≥98 with evidence paths)                                                                                                                                                                             |

---

## Architecture

```mermaid
flowchart LR
  subgraph Engine["Deterministic core (pure TS, framework-free)"]
    SIM["simulation/\nseeded engine · timeline\nqueue math (EWMA + Little's Law)"]
    NAV["nav/\nA* over weighted zone graph\naccessible routing"]
    I18N["i18n/\n6 locale dictionaries\nparity-tested"]
    KB["ai/knowledge/\nauthored stadium KB ×6 locales"]
  end

  subgraph Server["Next.js route handlers (server)"]
    HUB["telemetry hub\n1 sim instance · 3s ticks"]
    SSE["/api/telemetry/stream (SSE)\n+ polling fallback"]
    AI["/api/ai/* — chat · triage ·\nask-ops · announce · handover"]
    AUTH["/api/auth/* + proxy.ts RBAC\n(jose HS256 httpOnly cookie)"]
  end

  subgraph Providers["LLM provider layer"]
    IFACE["LLMProvider\nchat · generateStructured · stream"]
    MOCK["MockProvider\ndeterministic · network-free\n(default, all tests)"]
    GEM["GeminiProvider\nserver-only · flash model"]
    GUARD["guards · LRU cache ·\nrate limits · tool allowlist"]
  end

  subgraph Client["Client (one shared connection)"]
    STORE["Zustand store\nalerts · acks · demo mode"]
    FAN["Fan: assistant · navigate ·\nmatch · food"]
    OPS["Ops: heatmap · queues ·\nincidents · copilot · PA studio"]
    VOL["Volunteer hub"]
  end

  SIM --> HUB --> SSE --> STORE
  STORE --> FAN & OPS & VOL
  NAV --> FAN
  KB --> IFACE
  AI --> IFACE --> MOCK & GEM
  GUARD --- IFACE
  AUTH --- OPS & VOL
```

More detail: [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) and the ADRs in [docs/adr/](docs/adr/).

## Feature tour

- **Fan Companion** (no login) — [`/assistant`](docs/screenshots/03-assistant-ar.png) streaming multilingual concierge · [`/navigate`](docs/screenshots/05-navigate.png) congestion-aware + step-free routing · [`/match`](docs/screenshots/06-match.png) scoreboard + AI commentary personas · `/food` queue-aware pre-order (demo checkout, clearly labeled, never a payment form)
- **Ops Command Center** (staff login) — [`/ops`](docs/screenshots/02-ops-dashboard.png) heatmap + queue board + alert feed + handover · `/ops/incidents` AI triage + dedup · [`/ops/announcements`](docs/screenshots/04-pa-studio.png) PA studio → 6-locale broadcast · `/ops/ask` copilot with inline charts
- **Volunteer Hub** (volunteer login) — `/volunteer` post status, briefing, one-tap incident reporting

## Scripts

| Script                            | Purpose                                                               |
| --------------------------------- | --------------------------------------------------------------------- |
| `npm run dev` / `build` / `start` | Develop / production build / serve                                    |
| `npm run lint` · `typecheck`      | ESLint strict-type-checked (zero warnings) · `tsc --noEmit`           |
| `npm run test` · `test:coverage`  | Vitest unit + component tests (coverage thresholds enforced)          |
| `npm run test:e2e`                | Playwright e2e + axe scans + security-header + JS-budget tests        |
| `npm run check:secrets`           | Greps the built client bundle for secrets (fails CI on a leak)        |
| `npm run verify`                  | The milestone gate: lint → typecheck → coverage → build → secret scan |

## Tech stack & rationale

Next.js 16 (App Router) + TypeScript strict · Tailwind CSS v4 · Zustand (slices + memoized selectors) · zod v4 (every API body, env, and LLM structured output) · jose + bcryptjs (hand-rolled minimal sessions) · lucide-react icons · @google/genai (server-only) · Vitest + Testing Library · Playwright + @axe-core/playwright. No heavy UI kit, no chart library (the bar chart and the entire stadium plan are hand-rolled SVG — zero image assets). Deviations and tradeoffs are recorded as ADRs in `docs/adr/`.

## Honesty labels

All telemetry is deterministic simulation, labeled on every surface. The concession checkout is a **demo order — no real payment** and never renders a payment form. Mock-AI mode is announced by a banner. Fictional teams ("Blue" vs "Gold") — no real match data claimed.

## License

MIT — see [LICENSE](./LICENSE).
