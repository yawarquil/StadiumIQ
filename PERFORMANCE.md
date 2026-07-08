# Performance

All numbers below are **measured**, not estimated: Lighthouse via the Playwright-bundled Chromium against the production server (`npm run start`), and first-load JS via the Resource Timing API in the e2e suite.

## Lighthouse (production build)

Run with Lighthouse 12, `--preset=desktop`, on `npm run start`:

| Route         | Performance | Accessibility | Best Practices |
| ------------- | ----------- | ------------- | -------------- |
| `/` (landing) | **100**     | **100**       | 96             |
| `/assistant`  | **100**     | **100**       | 96             |
| `/ops`        | **100**     | **100**       | 96             |

Desktop Core Web Vitals on `/`: FCP 0.7s, **LCP 0.7s**, TBT 0ms, CLS 0.05, Speed Index 0.7s.

Mobile (default Lighthouse throttling, `/`): Performance 89, Accessibility 100, Best Practices 96 — LCP 3.0s and TBT 250ms under the simulated 4×-CPU/slow-4G throttle account for the gap from 100; the desktop run shows the un-throttled ceiling.

**The single Best-Practices deduction (96, not 100)** is one Chrome DevTools "issue": our Content-Security-Policy denies a dependency's `eval()` fast-path. That is the CSP **working as intended** — `eval` is blocked, the library falls back safely, and Chrome logs the denial. Removing the deduction would mean weakening the CSP, which we deliberately won't do. See SECURITY.md → deliberate decisions.

### Reproduce

```bash
npm run build && npm run start &
CHROME_PATH=<playwright chromium> npx lighthouse@12 http://localhost:3000/ \
  --preset=desktop --only-categories=performance,accessibility,best-practices \
  --chrome-flags="--headless=new --no-sandbox --disable-dev-shm-usage"  # last flag matters in containers
```

## First-load JS budget (enforced in CI)

`e2e/perf-measure.spec.ts` fails the build if any route's **render-critical** JS exceeds the 250 KB budget from the brief. "Render-critical" = scripts fetched to render the route (`initiatorType === "script"`), excluding `<link rel="prefetch">` chunks for _other_ routes — the same accounting Next's own "First Load JS" uses. Measured via `PerformanceResourceTiming.encodedBodySize` (real bytes over the wire).

| Route                                             | Render-critical first-load JS |
| ------------------------------------------------- | ----------------------------- |
| `/login`                                          | 239 KB                        |
| `/`, `/assistant`, `/navigate`, `/match`, `/food` | 247 KB                        |

Largest shared chunks (gzipped): react-dom ~69 KB, **zod ~63 KB** (used app-wide — every API validates with it and the client validates every SSE frame), the six-locale i18n dictionaries + knowledge base ~38 KB. These are shared vendor chunks amortized across all routes.

## Optimizations applied (and the reasoning)

- **One shared SSE connection, app-wide.** A single server-side simulation hub ticks once every 3s and fans out to all subscribers; the client opens exactly one `EventSource` (with exponential-backoff reconnect and a 5s polling fallback). No route holds its own poller. — `src/lib/telemetry/host.ts`, `src/features/telemetry/transport.ts`
- **A tick re-renders only the zones that changed.** Each `ZoneShape` subscribes to its own slice of the store via a shallow-compared selector, so a telemetry tick that nudges three zones repaints three shapes, not the whole map. — `src/features/crowd/ZoneShape.tsx`, `selectZoneView`
- **The simulation engine is off every route's first load.** `DemoBar` dynamically imports the demo controller (which pulls the engine) only when the demo actually starts; the SSE transport is likewise imported lazily in an effect. — `src/features/demo/DemoBar.tsx`, `src/components/AppProviders.tsx`
- **Zod stays out of type-only consumers.** Telemetry _types_ live in a zod-free `src/lib/telemetry/types.ts`; the zod _schema_ lives in `snapshot.ts` and is imported only where validation actually runs (SSE transport, route handlers). Type-only importers (store, mitigation, UI) never bundle zod through the type edge.
- **Streamed AI responses + LRU cache.** Answers stream token-by-token for perceived latency; a 100-entry / 5-minute LRU keyed by `normalized(query)+locale+dataVersion` serves repeats instantly (and can never serve an answer computed against stale telemetry). — `src/lib/ai/cache.ts`, `src/app/api/ai/chat/route.ts`
- **Zero image assets.** The entire stadium plan, heat legend, and the copilot bar chart are hand-rolled SVG/CSS. No image payloads, no layout shift from images (CLS 0.05).
- **Self-hosted fonts via `next/font`** (Archivo + Noto Sans Arabic); the Arabic face is unicode-range gated so it costs nothing until Arabic is rendered.

## Notes

- The gap between mobile (89) and desktop (100) Performance is throttling, not architecture — LCP is a text paragraph (no image/font blocking) and TBT comes from React hydration of the interactive shell, which the un-throttled desktop run clears at 0ms.
- Coverage/perf both run in CI, so a regression that bloats a route past 250 KB or introduces an axe violation fails the build, not just the review.
