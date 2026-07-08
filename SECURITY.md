# Security

StadiumIQ is a hackathon demo, but its security posture is real: every control below is enforced in code and most are pinned by automated tests. This document is the map.

## Threat model

**Assets:** the Gemini API key (server secret), staff/volunteer sessions, the integrity of operational data shown to the control room (telemetry, incidents, announcements), and fans' trust (no PII is collected at all — fans never sign in).

**Adversaries considered:**

1. **Anonymous web attacker** — probing APIs, brute-forcing login, spamming AI endpoints, XSS/clickjacking attempts.
2. **Prompt injector** — a fan (or content smuggled into a request) trying to hijack the LLM: exfiltrate the system prompt, invoke non-allowlisted capabilities, or repurpose the assistant.
3. **Authenticated-but-wrong-role user** — a volunteer escalating to staff-only surfaces (PA broadcast, copilot, handover).
4. **Secret leakage** — server credentials reaching the client bundle or logs.

Out of scope for the demo (documented, not ignored): multi-instance session revocation, persistent audit trails, DDoS beyond per-session rate limiting.

## OWASP Top 10 → mitigation → file

| Risk                               | Mitigation                                                                                                                                                                                               | Where                                                                                                                                   |
| ---------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------- |
| A01 Broken Access Control          | RBAC decision table enforced in **edge proxy AND per-route guards** (defense in depth, one shared pure function so they cannot drift); pages redirect, APIs return 401/403                               | `src/lib/auth/access.ts`, `src/proxy.ts`, `src/lib/auth/guard.ts`; matrix test `src/lib/auth/auth.test.ts`; e2e `e2e/auth-rbac.spec.ts` |
| A02 Cryptographic Failures         | HS256-signed JWT sessions (`jose`) with **pinned `iss`/`aud` claims** (foreign-issuer tokens fail even with a leaked key), bcrypt-hashed passwords, httpOnly + SameSite=Lax (+ `Secure` in production) cookies                                                                                  | `src/lib/auth/session.ts`, `src/lib/auth/users.ts`                                                                                      |
| A03 Injection                      | Every API body is a zod `strictObject` (unknown keys rejected); no SQL (no DB); **no `dangerouslySetInnerHTML` anywhere** — LLM output renders as plain text nodes, never HTML                           | all `src/app/api/**/route.ts`; grep the repo for `dangerouslySetInnerHTML` → zero hits                                                  |
| A04 Insecure Design                | Prompt-injection defenses designed in layers (below); deterministic mitigation/triage rules keep operational suggestions auditable rather than hallucinated                                              | `src/lib/ai/guards.ts`, `src/lib/ai/mitigation.ts`, `src/lib/ai/triage.ts`                                                              |
| A05 Security Misconfiguration      | Strict CSP (same-origin everything, `object-src 'none'`, `frame-ancestors 'none'`), `X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy`, `X-Frame-Options` — asserted by an automated test | `next.config.ts`; test `e2e/smoke.spec.ts` ("security headers are served on every response")                                            |
| A06 Vulnerable Components          | Small dependency surface (no UI kit, no chart lib); `npm ci` lockfile in CI                                                                                                                              | `package.json`, `.github/workflows/ci.yml`                                                                                              |
| A07 Identification & Auth Failures | Login throttled on **two dimensions — 5/min/IP and 10/min/account** (rotating IPs can't hammer one mailbox); generic failure message + dummy-hash compare on unknown email (no user enumeration, no timing oracle); 8h session expiry                                                | `src/app/api/auth/login/route.ts`, `src/lib/auth/users.ts`; e2e proves identical 401 bodies for wrong-password vs unknown-user **and a 429 + Retry-After under brute force**          |
| A08 Software & Data Integrity      | CI gate: lint → typecheck → coverage-gated tests → build → **client-bundle secret scan** (demo fallback + live `AUTH_SECRET`/`GEMINI_API_KEY` values) → e2e+axe                                                                                                       | `.github/workflows/ci.yml`, `scripts/check-no-secrets.mjs`                                                                              |
| A09 Logging & Monitoring Failures  | No secrets or PII ever logged; AI cache logs keys only in dev; raw provider errors are never shown to users (typed error codes → localized fallback copy)                                                | `src/app/api/ai/chat/route.ts`, `src/lib/ai/provider.ts`                                                                                |
| A10 SSRF                           | The server makes exactly one class of outbound call (Google GenAI SDK to a fixed endpoint); no user-supplied URLs are ever fetched                                                                       | `src/lib/ai/geminiProvider.ts`                                                                                                          |

## Prompt-injection defenses (layered, unit-tested)

1. **Input hygiene** — user text is capped at 2,000 chars, control characters stripped, and `<user_input>` delimiter escapes neutralized _before anything else sees it_ (`sanitizeUserText`).
2. **Detection & refusal before the provider** — multilingual instruction-override patterns (`ignore previous instructions…`, `olvida tus instrucciones…`, jailbreak/DAN phrasing) and system-prompt probes are answered with a polite canned refusal **without ever calling a provider** — true for both Mock and Gemini modes. `guards.test.ts` pins attacks _and_ benign look-alikes ("show me instructions to the prayer room" must pass).
3. **System prompts pinned server-side** — routes build them (`src/lib/ai/prompts.ts`); the client cannot supply or read them. The assistant never reveals its instructions (tested).
4. **Tool allowlist enforced in code, not prompt** — `executeAiTool` dispatches only `getZoneOccupancy | getQueueStats | getTrend | getIncidents`; anything else returns a typed `tool-not-allowed` error regardless of what any prompt says; arguments are zod-validated strict objects (`src/lib/ai/tools.ts` + tests).
5. **Structured outputs validated** — every Gemini structured response is zod-parsed; on any failure the deterministic rule engine's output is used instead (triage, announcements), so the app never acts on malformed model output.
6. **Rate limiting** — all `/api/ai/*` routes: token bucket, 10 req/min per session (anonymous session cookie with IP fallback), 429 + `Retry-After` (unit + e2e tested).

## Deliberate demo decisions (and their production paths)

- **Demo credentials are public on the login page** — intentional: the evaluator path must be one click. They exercise the _real_ auth path (bcrypt compare, JWT, RBAC). Production: replace the two-user directory with a real IdP (OIDC) behind the same `SessionUser` interface.
- **`AUTH_SECRET` dev fallback** — with no env vars the app must boot (zero-config rule), so an obviously-named constant (`stadiumiq-demo-fallback-secret-not-for-production-2026`) signs sessions in dev. The secret scan proves it never ships in the client bundle; production MUST set `AUTH_SECRET` (32+ chars).
- **CSP includes `script-src 'unsafe-inline'`** — required by Next.js App Router bootstrap inline scripts without a nonce pipeline. Notably the CSP still **blocks `eval`**: Lighthouse's only Best-Practices deduction is Chrome logging our CSP denying a dependency's `eval` fast-path (which falls back safely) — the header doing its job. Production hardening: nonce-based CSP via the proxy.
- **In-memory rate limiting and stores** — per-process by design for the demo. Production: Redis-backed token buckets and a real datastore behind the same interfaces (`src/lib/rateLimit.ts`, `src/lib/incidents/store.ts` are already isolated behind functions).
- **HSTS** is not set by the app: it must be added by the TLS-terminating host/proxy only over HTTPS (`Strict-Transport-Security: max-age=63072000; includeSubDomains`).

## Privacy

Fans never authenticate; no personal data is collected or stored. Chat history lives only in the browser session's memory. Incident reports contain free text authored by staff/volunteers and are held in process memory only (lost on restart) — nothing persists.
