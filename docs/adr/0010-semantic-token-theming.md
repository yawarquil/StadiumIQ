# ADR 0010 — Runtime light/dark theming via semantic CSS-variable tokens

**Status:** Accepted

## Context

The app originally hard-coded two visual registers — a light "concourse" look for fan pages and a dark "control room" look for ops — with per-surface Tailwind classes (`bg-white`/`text-ink` vs `bg-surface`/`text-cloud`). Product direction changed to a single **"Premium Broadcast Night"** identity with a **user-controlled light/dark toggle across the whole app**. Hard-coded per-surface colors can't flip at runtime, and adding a theming library (`next-themes`) would pull in a dependency this codebase deliberately avoids (it hand-rolls sessions, i18n and state for the same reason).

## Decision

Theme entirely through **semantic design tokens backed by runtime CSS variables**, no new dependency:

- `globals.css` defines role tokens (`--fg`, `--bg`, `--surface`, `--line`, `--accent`, `--pitch`, `--gold`, `--alert`, …) once per theme: the default `:root` set is light; a `.dark` class overrides them to the broadcast-night values. Tailwind v4 `@theme inline` maps utilities (`text-fg`, `bg-surface`, `text-accent`) to those vars, so every utility flips with the class. Legacy ops tokens (`cloud`, `edge`, `live`, …) are kept as **aliases** onto the same vars so existing classes flip too.
- A tiny hand-rolled `ThemeProvider` (mirroring `LocaleProvider`) toggles `.dark` on `<html>` and persists the choice; a `beforeInteractive` `public/theme-init.js` applies it **before first paint** (no flash, and no `dangerouslySetInnerHTML` — it's an external file, preserving the security guarantees).
- Fill-vs-text conflicts are split into distinct tokens (`brand`/`brand-fg`, `gold`/`gold-fg`, `accent`/`accent-fg`) so a bright fill always pairs with fixed-contrast text in both themes.

## Consequences

- **One toggle themes the entire app**; fan and ops share one token vocabulary instead of two hard-coded registers.
- **Contrast is guaranteed in both themes:** `src/lib/theme-contrast.test.ts` audits every text/background pair for light **and** dark at ≥4.5:1, and `e2e/a11y.spec.ts` runs axe on the routes in both themes — so a token edit can't silently regress AA.
- **No flash, no dependency, no inline script.** The pre-paint file keeps hydration clean and the CSP/`dangerouslySetInnerHTML` posture intact.
- **Cost:** a one-time migration of hard-coded color classes to the semantic vocabulary (self-contained status badges kept their own AA-internal colors and were left as-is).
