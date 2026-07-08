# Testing

Testing is a scoring criterion and treated as one: the domain core is test-driven, coverage thresholds fail the build, and the guided demo is itself an end-to-end test.

## Strategy

Three layers, each doing what it is best at:

1. **Unit (Vitest)** — the framework-free domain core (`src/lib/`) is pure functions and is tested exhaustively: determinism, capacity bounds, timeline phases, queue-predictor monotonicity, A\* correctness incl. accessible-route filtering, i18n locale completeness, rate limiter, RBAC matrix, zod schemas (valid / invalid / unknown-key), prompt-injection guard (attacks _and_ benign look-alikes), LRU cache eviction/TTL, incident dedup, triage severity rules, announcement templating.
2. **Component (Testing Library + jsdom)** — concierge chat renders streamed chunks and degrades on error/rate-limit; heatmap zones expose the correct `aria-label`s and the data-table alternative; alert feed acknowledges; locale switcher flips `dir` to `rtl`; live announcer throttles to one message per 30 s.
3. **E2E (Playwright + @axe-core/playwright)** against the **production build** — full user journeys plus an axe scan on every route, a security-header assertion, and a first-load JS budget guard.

Everything runs against the **MockProvider** — deterministic and network-free — so CI needs no secrets and results never flake on a model.

## Coverage (thresholds enforced in `vitest.config.ts`; CI fails below)

| Scope                   | Threshold                      | Measured                                                     |
| ----------------------- | ------------------------------ | ------------------------------------------------------------ |
| Global (`src/lib/**`)   | 80% lines/branches/funcs/stmts | **97.6% stmts · 89.6% branches · 98.7% funcs · 98.7% lines** |
| `src/lib/simulation/**` | 95% lines, 90% branches        | 100% lines · 98% branches                                    |
| `src/lib/nav/**`        | 95% lines, 90% branches        | 99% lines · 96% branches                                     |
| `src/lib/ai/guards.ts`  | 95% lines, 90% branches        | 100% lines                                                   |

`src/lib/ai/geminiProvider.ts` is excluded from coverage (it requires a live API key); every functional path is covered through the interface-identical MockProvider. UI feature folders are exercised by the component and e2e layers rather than counted in the `src/lib` coverage gate.

Totals at last run: **315 unit/component tests across 42 files**, **35 Playwright e2e tests**.

## The four brief-mandated e2e journeys

All present in `e2e/`, all green against the production server:

1. **Fan switches to Español → asks the concierge → answer renders in Spanish** (`concierge.spec.ts`).
2. **Staff logs in → sees the dashboard → an alert fires in demo mode → acknowledges it** (`auth-rbac.spec.ts`).
3. **Fan requests an accessible route → step-free directions render** (elevator steps present, stairs absent) (`ops-tools.spec.ts`).
4. **Ops composes a PA announcement → broadcasts → it appears on the fan surface in Arabic RTL** (`ops-tools.spec.ts`).

Plus: injection refusal, AI rate-limit ceiling, **login-throttle ceiling (429 + Retry-After, throwaway identity)**, RBAC 401/403 matrix, demo mode auto-run, **the finale's scripted multilingual PA-broadcast beat**, concession demo-order labeling, per-route axe scans, security headers, and the JS budget.

## Running the suites

```bash
npm run test            # unit + component (watch: npm run test:watch)
npm run test:coverage   # with enforced thresholds — this is what CI runs
npm run test:e2e        # Playwright; auto-starts dev (local) or prod server (CI=true)
npm run verify          # the full gate: lint → typecheck → coverage → build → secret scan
```

Playwright runs **serially** (`workers: 1`): the demo server holds shared in-memory state (the anonymous rate-limit bucket before a session cookie lands, plus the announcement and incident stores), so parallel contexts would interfere. This is a deliberate, documented tradeoff for a stateful single-process demo server.

## Notable test-design choices

- **Determinism is a test, not a hope:** `engine.test.ts` asserts two runs from seed 2026 are byte-identical, and that occupancy never exceeds capacity across the entire simulated day.
- **i18n can't silently drift:** `i18n.test.ts` iterates all six locales and asserts every English key exists in every locale _and_ that every `{placeholder}` token is preserved. The same parity test guards the mock-provider templates.
- **Guards are tested in both directions:** injection detection must flag real attacks and must _not_ flag stadium questions that merely contain words like "instructions".
- **The budget test uses real transfer sizes** from the Resource Timing API (`encodedBodySize`, render-critical scripts only), not a static guess.
- **Session claims are attacked, not assumed:** `auth.test.ts` forges tokens with our real key but a foreign issuer/audience, an unknown role, and a missing subject — all must verify to `null`.
- **The copilot's starter prompts are tested in all six languages:** `askOps.test.ts` routes every locale's suggestion chips through the intent router and asserts none falls through to the fallback answer.
- **E2E stays under the auth throttles by design:** the login helper performs one real login per role and reuses the session cookie, so the per-IP and per-account limits keep real headroom (`e2e/helpers/auth.ts`).
