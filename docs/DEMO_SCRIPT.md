# StadiumIQ — 3-minute demo script

A tight, judge-facing walkthrough. Everything below runs with **zero configuration** (`npm run dev`, no env vars) in offline Mock-AI mode. Times are a guide; the guided tour (`/?demo=finale`) drives the telemetry unattended so you can talk over it.

**Setup (before you start):** open two tabs — one on **`/?demo=finale`** (starts the accelerated match day) and one on **`/login`** ready with the ops demo card.

---

### 0:00 — The pitch (Landing, `/`)

> "StadiumIQ is the AI nerve center for the FIFA World Cup 2026 Final at MetLife — 82,500 people, one control room. It's **one Next.js app with three surfaces** — fans, the control room, and volunteers on the ground — and every number you'll see is a **labeled deterministic simulation**, seed 2026. No live data is ever claimed."

Point out the three role cards and the "Simulated telemetry · seed 2026" badge. Press **Play demo scenario** (or note the `?demo=finale` tab is already running).

### 0:20 — The control room (Ops Command Center, `/ops`)

Log in with the **Ops lead** card (`ops@stadiumiq.demo` / `WorldCup2026!`) → land on `/ops`.

> "This is the command center. A hand-drawn SVG heatmap of all 16 zones — gates, concourses, the bowl — updating live over **one shared SSE connection**. Beside it, the gate queue board: queue length, throughput, and a **predicted wait** from EWMA + Little's Law. Watch Gate C."

### 0:40 — The money moment: the 52′ surge

> "At the 52nd minute the scripted second-half surge pushes **Gate C past 80%**. StadiumIQ raises a threshold alert **and** attaches an **AI mitigation** — 'Open Gate D for overflow, route via the West Concourse, estimated relief 10 minutes.' That's the deterministic rule engine, so the suggestion is auditable, not hallucinated."

Click **Acknowledge** — the alert state persists. _(Criteria: Problem Alignment, Efficiency, Code Quality.)_

### 1:00 — Multilingual PA broadcast (PA Studio, `/ops/announcements`)

> "The operator drafts one line in English — 'Gate C is congested, use Gate D.' One click, **six languages** with a tone check, including **Arabic**. Broadcast — and it lands on every fan's screen in their own language."

Type the draft → **Generate 6 languages** → show the six cards + green tone check → **Broadcast to fan surfaces**. _(Criteria: Multi-language track, Security — injection-guarded provider.)_

### 1:30 — The fan's phone, in Arabic (Fan Companion, `/assistant`)

Open the fan tab, switch the language selector to **العربية**.

> "The entire fan experience mirrors to **right-to-left** — nav, layout, icons — via CSS logical properties, not a bolt-on. The concierge answers stadium questions from an authored knowledge base, streaming token-by-token. And the PA broadcast we just sent appears here **in Arabic**."

Ask a question (or tap a suggestion). Note the broadcast banner. _(Criteria: Accessibility — WCAG 2.2 AA, RTL; Multi-language.)_

### 2:00 — Wayfinding & match (`/navigate`, `/match`)

> "Navigation runs a **congestion-aware A\*** over the same live occupancy — a crowded concourse literally reroutes you — with a **step-free toggle** for accessibility. And the match center generates **AI commentary** in three personas, revealed line-by-line, announced politely to screen readers."

Pick a destination → show the step-free route. Flip a commentary persona. _(Criteria: Navigation track, Accessibility.)_

### 2:30 — Boots on the ground (Volunteer Hub, `/volunteer`)

Log in with the **Gate C coordinator** card (`volunteer@stadiumiq.demo` / `GateC2026!`).

> "A steward sees their post, the live queue, and the current briefing. One tap files an incident — and it runs the **same AI triage** ops uses: severity P1–P4, category confirmation, suggested actions, duplicate detection."

Submit a quick incident → show the triage result. _(Criteria: Decision-support track, Security — RBAC: this role is 403'd from staff APIs.)_

### 2:50 — Why it holds up

> "Zero-config: it boots with no API key in offline Mock-AI mode, so you can run it in one command. Under the hood: **363 unit tests + 60 e2e** against the production build, axe on every route, a client-bundle secret scan, and Lighthouse 100. Everything you saw is labeled simulation — no fake payments, no fake data."

Close on `npm run verify` (all green) or the badges in the README.

---

## One-line fallbacks (if something is slow)

- **Demo not moving?** It loops every ~90 s; the Gate C surge is ~47 s in. Reload `/?demo=finale`.
- **Want the alert instantly?** On `/ops`, the finale demo is the reliable trigger (press **Play demo scenario**).
- **Arabic didn't mirror?** Confirm the selector shows العربية; `dir="rtl"` is on `<html>`.
- **No AI key?** That's expected — the banner says "AI running in offline demo mode"; every AI feature is served deterministically.
