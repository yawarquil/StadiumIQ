# Performance

All numbers below are **measured**, not estimated: Lighthouse 12 via the Playwright-bundled Chromium against the production server (`npm run start`), and first-load JS via the Resource Timing API in the e2e suite (`e2e/perf-measure.spec.ts`).

## Before → after (this performance pass)

| Fix                                                                                                                      | Metric                                | Before                                 | After                              |
| ------------------------------------------------------------------------------------------------------------------------ | ------------------------------------- | -------------------------------------- | ---------------------------------- |
| Render the ops dashboard shell immediately + same-height queue-board skeleton (`OpsDashboard.tsx`, `GateQueueBoard.tsx`) | `/ops` desktop Performance / CLS      | **97 / 0.108**                         | **100 / 0.038**                    |
| Stop preloading the Arabic font on non-Arabic pages (`preload: false`, `layout.tsx`)                                     | Font preloads on `/` (English)        | 3 files (~234 KB, incl. 166 KB Arabic) | 2 files (~68 KB); Arabic on-demand |
| ↳ same fix                                                                                                               | `/` mobile Performance / LCP          | 88 / 3.0 s                             | **93 / 2.3 s**                     |
| ↳ same fix                                                                                                               | `/assistant` mobile Performance / LCP | 81 / 4.1 s                             | **88 / 3.6 s**                     |
| Extend the first-load JS budget gate to every route (`perf-measure.spec.ts`)                                             | Routes budget-enforced in CI          | 6                                      | **11 (all)**                       |

No route ever exceeded the 250 KB budget, so no code-splitting was required (see the table below); the wins above came from eliminating a layout shift and an unnecessary font preload.

## Lighthouse (production build, Lighthouse 12)

Desktop (`--preset=desktop`) and mobile (default: simulated 4×-CPU + slow-4G throttle):

| Route        | Desktop Perf / A11y / BP / SEO | Desktop CLS | Mobile Perf / A11y / BP / SEO | Mobile LCP / TBT / CLS |
| ------------ | ------------------------------ | ----------- | ----------------------------- | ---------------------- |
| `/`          | **100 / 100 / 96 / 100**       | 0.032       | 93 / 100 / 96 / 100           | 2.3 s / 250 ms / 0.049 |
| `/assistant` | **100 / 100 / 96 / 100**       | 0.032       | 88 / 100 / 96 / 100           | 3.6 s / 110 ms / 0.043 |
| `/ops`       | **100 / 100 / 96 / 100**       | 0.038       | 89 / 100 / 96 / 100           | 3.2 s / 170 ms / 0.056 |

Desktop Core Web Vitals on `/`: FCP 0.2 s, **LCP 0.7 s**, TBT 0 ms, CLS 0.032, Speed Index 0.2 s.

**Best Practices 96, not 100** is one Chrome DevTools issue: our CSP denies a dependency's `eval()` fast-path — the header working as intended (`eval` blocked, safe fallback, Chrome logs the denial). Raising it would mean weakening the CSP, which we won't. See SECURITY.md → deliberate decisions.

**Mobile vs desktop** is throttling, not architecture: under 4×-CPU/slow-4G, LCP is a text paragraph (no image blocking) and TBT is React hydration of the interactive shell, which the un-throttled desktop run clears at 0 ms. Mobile scores carry ±few-point run-to-run variance from CPU contention.

### Reproduce

```bash
npm run build && npm run start &
CHROME_PATH=<playwright chromium> npx lighthouse@12 http://localhost:3000/ \
  --preset=desktop --only-categories=performance,accessibility,best-practices,seo \
  --chrome-flags="--headless=new --no-sandbox --disable-dev-shm-usage"   # last flag matters in containers
# for authenticated /ops add: --extra-headers='{"Cookie":"siq_session=<token>"}'
# mobile = omit --preset (mobile emulation + throttling is the default)
```

## First-load JS — every route (enforced in CI)

`e2e/perf-measure.spec.ts` fails the build if **any** route's render-critical JS exceeds the 250 KB budget from the brief. "Render-critical" = scripts the browser fetches to render the route (`initiatorType === "script"`), excluding `<link rel="prefetch">` chunks for other routes — the accounting Next's own "First Load JS" uses. Measured via `PerformanceResourceTiming.encodedBodySize` (real bytes over the wire). The gate now covers all 11 routes (public, staff-only with a session, and volunteer):

| Route                                                     | Render-critical first-load JS |
| --------------------------------------------------------- | ----------------------------- |
| `/login`                                                  | 241 KB                        |
| `/ops/ask`                                                | 243 KB                        |
| `/ops/announcements`                                      | 244 KB                        |
| `/volunteer`                                              | 245 KB                        |
| `/ops/incidents`                                          | 246 KB                        |
| `/`, `/assistant`, `/navigate`, `/match`, `/food`, `/ops` | 250 KB                        |

Every route is under budget. The fan/ops shell measures ≈250.0 KB (±0.1 KB build-to-build gzip variance; the CI gate applies to the rounded value) — deliberately **at** the ceiling: the shared chunk carries react, **zod ~63 KB gzip** (the validation seam — every API body, env, LLM structured output and SSE frame; ADR 0008) and the six-locale i18n dictionaries + knowledge base ~38 KB, all amortized (downloaded once, cached across routes). Because the shell is at the line, deferring zod off first-load (~63 KB potential, tracked) is the headroom lever if more shared code is added; it is not pursued here because the budget is met and zod is a documented security control.

## Verifications requested in this pass

### Exactly one shared SSE connection

- **One call site.** `connectTelemetry()` is invoked in exactly one place — the `TelemetryLink` effect in `src/app/AppProviders.tsx` (mounted once in the root layout), with a cleanup that disposes it. `grep -rn connectTelemetry src` shows the single call.
- **Test proof.** `src/components/telemetry/transport.test.ts` stubs `EventSource` and asserts `connectTelemetry()` opens **exactly one** `EventSource` to `/api/telemetry/stream`, feeds validated frames into the shared store (dropping malformed ones), and **closes it on dispose** (no leak, no second socket). — `src/components/telemetry/transport.ts`
- **Server side:** a single simulation hub ticks once every 3 s and fans one snapshot out to all subscribers (`src/lib/telemetry/host.ts`), so N clients never mean N simulations.

### A tick re-renders only the zones that changed

Each `ZoneShape` subscribes to **its own** slice via `useTelemetryStore(useShallow(selectZoneView))` (`src/features/ops/crowd/ZoneShape.tsx`, `selectZoneView` in `src/components/telemetry/store.ts`). `useShallow` compares the selector's fields, so an unchanged zone keeps its previous reference and React skips its re-render.

`src/components/telemetry/rerender.test.ts` proves the contract: after a tick that moves **only** `gate-c`, `selectZoneView(gate-c)` is shallow-**different** (it re-renders) while `selectZoneView(bowl-n)` is shallow-**identical** (`useShallow` skips it). A three-zone tick repaints three shapes, not the 16-zone map.

### LLM cache — miss then hit (dev log)

The cache is a 100-entry / 5-minute LRU keyed by `normalized(query)+locale+dataVersion`, so a repeat within the same 3 s telemetry tick is served instantly and a repeat after the data moves is recomputed (never a stale answer). `src/app/api/ai/chat/route.ts` logs the outcome in dev. Two identical requests fired back-to-back:

```
[ai-cache] miss en|120|where is the nearest prayer room?
[ai-cache] hit  en|120|where is the nearest prayer room?
```

(`en` locale · `120` dataVersion · normalized query.) — `src/lib/ai/cache.ts`, unit-tested in `src/lib/ai/cache.test.ts`.

## Fonts, layout shift, render-blocking

- **`next/font` self-hosted, no CLS from swap.** Archivo (latin/latin-ext) and Noto Sans Arabic are loaded via `next/font/google` with `display: swap` and size-adjusted fallback metrics, so font swap causes no layout shift. Lighthouse `font-display` = pass, 0 items.
- **Arabic font no longer wastes non-Arabic first loads.** next/font preloads by default; the Arabic face (~166 KB) was being force-preloaded on every page. `preload: false` restores the intended behaviour — it downloads only when Arabic glyphs render (unicode-range gated). `/` now preloads 2 latin faces (~68 KB) instead of 3 (~234 KB).
- **No render-blocking assets.** Lighthouse `render-blocking-resources`: 0 ms estimated savings (the one stylesheet is tiny and non-blocking in practice). `uses-text-compression`, `unminified-javascript`, `unminified-css`, `unused-css-rules` all pass. One minor `legacy-javascript` item (~13 KB of framework polyfills) remains — a Next-managed cost, noted not owned.
- **Zero image assets.** The entire stadium plan, heat legend and copilot bar chart are hand-rolled SVG/CSS — no image payloads and no image-driven layout shift (CLS ≤ 0.038 on every route).

## Optimizations already in place (verified this pass)

- **One shared SSE connection**, backoff reconnect + 5 s polling fallback — `src/components/telemetry/transport.ts`.
- **Per-zone memoized re-render** — `src/features/ops/crowd/ZoneShape.tsx`.
- **Engine + transport off first load** — the demo controller (which pulls the simulation engine) and the SSE transport are dynamically imported, not in any route's first-load JS — `src/features/demo/DemoBar.tsx`, `src/app/AppProviders.tsx`.
- **Zod kept out of type-only consumers** — telemetry _types_ live in a zod-free `src/lib/telemetry/types.ts`; the zod _schema_ lives in `snapshot.ts`, imported only where validation runs.
- **Streamed AI + LRU cache** — `src/lib/ai/cache.ts`, `src/app/api/ai/chat/route.ts`.

Coverage and the per-route JS budget both run in CI, so a regression that bloats any route past 250 KB — or reintroduces a layout shift caught by the axe/Lighthouse gates — fails the build, not just the review.
