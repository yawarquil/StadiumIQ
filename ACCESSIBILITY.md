# Accessibility

**Conformance target: WCAG 2.2 Level AA.** `@axe-core/playwright` scans **every route** (`wcag2a, wcag2aa, wcag21aa, wcag22aa` tags) in the e2e suite and fails CI on any violation. Lighthouse Accessibility scores **100** on the audited routes (`/`, `/assistant`, `/ops`). This document states the conformance claim, the WCAG mapping, and how to verify by hand.

## Conformance statement

StadiumIQ substantially conforms to WCAG 2.2 AA. Automated auditing (axe-core, zero violations) covers every route on every CI run; the notes below document the manual-design decisions that automation can't fully verify (keyboard operation of the custom SVG map, screen-reader announcement throttling, RTL).

## Criterion-by-criterion (key items)

| WCAG           | Criterion                   | How StadiumIQ meets it                                                                                                                                                                    |
| -------------- | --------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1.1.1          | Non-text Content            | The stadium plan is hand-drawn SVG; decorative shapes are `aria-hidden`, every interactive zone carries a data-rich `aria-label`, icons are `aria-hidden` with text labels alongside      |
| 1.3.1          | Info & Relationships        | Semantic landmarks (`header`/`main`/`nav`/`section` with `aria-labelledby`), real `<table>` for the queue board and data-table view, `<ol>` for directions, labelled form controls        |
| 1.4.1          | Use of Color                | Heat buckets pair **color + pattern (dots/hatch) + a numeric % label** — occupancy is never conveyed by color alone (`src/features/crowd/heatScale.ts`)                                   |
| 1.4.3          | Contrast (Minimum)          | Palette tuned to ≥4.5:1 for text; the fan accent green was darkened to `#0d6b45` specifically to pass axe contrast on white                                                               |
| 1.4.10 / 1.4.4 | Reflow / Resize             | Responsive layout survives 200% zoom; scrollable regions (queue board, data table) are keyboard-focusable with `role="region"` + label                                                    |
| 2.1.1          | Keyboard                    | Everything operable by keyboard, including the SVG map: each zone is a `role="button"` `tabindex="0"` element activated by Enter/Space                                                    |
| 2.4.1          | Bypass Blocks               | Skip-to-content link as the first focusable element — localized into all six languages like every other control (`src/components/SkipLink.tsx`)                                                                                                                         |
| 2.4.7          | Focus Visible               | Global 3px focus ring; a higher-visibility cyan ring on the dark ops register; the SVG map draws focus on the zone shape itself                                                           |
| 2.5.5          | Target Size                 | Interactive controls are ≥44px (`min-h-11`)                                                                                                                                               |
| 2.3.3          | Animation from Interactions | `prefers-reduced-motion` disables the live-pulse and all transitions globally (`src/app/globals.css`)                                                                                     |
| 3.1.1 / 3.1.2  | Language of Page / Parts    | `<html lang>` tracks the active locale; broadcast translations carry per-locale `lang` + `dir` so mixed-language content is announced correctly                                           |
| 4.1.3          | Status Messages             | Live telemetry and new alerts use `aria-live="polite"` / `role="status"`, throttled to **one announcement per 30s** so screen readers aren't flooded (`src/components/LiveAnnouncer.tsx`) |

## Keyboard map

| Context             | Keys                                                                                                     |
| ------------------- | -------------------------------------------------------------------------------------------------------- |
| Global              | `Tab` / `Shift+Tab` move focus; skip link is first stop                                                  |
| Stadium map         | `Tab` through zones; `Enter` / `Space` inspects the focused zone                                         |
| Crowd panel         | Toggle buttons switch map ↔ data-table (both keyboard-reachable, `aria-pressed`)                         |
| Concierge / Ask Ops | `Enter` sends, `Shift+Enter` newlines (concierge); suggestion chips are buttons                          |
| Navigate            | Native `<select>`s; the step-free option is a `role="switch"` with `aria-checked`                        |
| Forms               | Standard tabbing; errors are `role="alert"` and linked via `aria-describedby`, inputs get `aria-invalid` |

## Screen-reader behavior

- **Telemetry is not chatty.** Occupancy changes every 3s but the announcer emits at most one alert message per 30s, always the newest unacknowledged one, via a visually-hidden `role="status"` region.
- **Alerts** use `role="status"` (polite) — never `assertive` — so they don't interrupt.
- **Match commentary** reveals line-by-line but announces only the newest line politely.
- **Broadcasts** are announced once per broadcast in the viewer's language.
- **Zone labels** read as e.g. "North Concourse, 82% capacity, trending up" — the same information the sighted heatmap conveys.

## RTL (Arabic)

Switching to العربية sets `dir="rtl"` on `<html>` and the entire layout mirrors via CSS **logical properties** (`ms-*`/`me-*`, `ps-*`/`pe-*`, `start-*`/`end-*`) rather than physical left/right — so padding, alignment, nav order, chat bubble sides, and the demo button all flip correctly. Directional icons (send arrow, "arrived" chevron) are mirrored with `rtl:-scale-x-100`. Arabic glyphs render via Noto Sans Arabic (loaded through `next/font`, unicode-range gated so it costs nothing until Arabic is shown). See `docs/screenshots/03-assistant-ar.png`.

## Error surfaces are first-class citizens

The 404 page and the app-level error boundary are localized, landmarked (`<main id="main">`), and reachable by the same skip link as every other page — an Arabic-speaking fan who mistypes a URL gets الصفحة غير موجودة with a route home, not a bare English stack screen (`src/app/not-found.tsx`, `src/app/error.tsx`).

## Verify by hand

```bash
npm run test:e2e     # axe scans every route; fails on any violation
```

Then, with `npm run dev`: tab through `/ops` with no mouse (the SVG map included), switch to العربية on `/assistant` and confirm the mirror, and toggle OS reduced-motion to confirm the pulse stops.
