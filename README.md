# StadiumIQ — the AI nerve center for FIFA World Cup 2026

> Smart Stadiums & Tournament Operations · One Next.js app, three role surfaces (Fan · Ops · Volunteer) · Deterministic simulated telemetry (seed 2026) · Mock-first GenAI layer

**Status: under construction, milestone by milestone.** This README is completed in the final
hardening milestone with the criteria-evidence table, brief-track mapping, architecture diagram
and screenshots. What is documented below already works.

## Quickstart (3 commands, zero configuration)

```bash
npm install
npm run verify   # lint → typecheck → unit tests + coverage → build
npm run dev      # http://localhost:3000
```

No environment variables are required: with none set, the app boots into **offline Mock-AI
demo mode** and every test suite runs without secrets. See `.env.example` for the two optional
variables (`GEMINI_API_KEY`, `AUTH_SECRET`).

## Scripts

| Script                           | Purpose                                                               |
| -------------------------------- | --------------------------------------------------------------------- |
| `npm run dev`                    | Development server                                                    |
| `npm run build` / `start`        | Production build / serve                                              |
| `npm run lint`                   | ESLint (typescript-eslint strict-type-checked, zero warnings allowed) |
| `npm run typecheck`              | `tsc --noEmit` (strict + `noUncheckedIndexedAccess`)                  |
| `npm run test` / `test:coverage` | Vitest unit + component tests (coverage thresholds enforced)          |
| `npm run test:e2e`               | Playwright e2e + axe-core accessibility scans                         |
| `npm run verify`                 | The milestone gate: lint → typecheck → coverage tests → build         |

## Honesty labels

All telemetry is a clearly-labeled deterministic simulation (“Simulated telemetry · seed 2026”).
This project never claims live FIFA or stadium data, never renders a real payment form, and
labels every demo-only flow as such.

## License

MIT — see [LICENSE](./LICENSE).
