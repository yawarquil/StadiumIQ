# Accessibility

**Conformance target: WCAG 2.2 Level AA.** `@axe-core/playwright` scans **every one of the 11 routes** (`wcag2a, wcag2aa, wcag21aa, wcag22aa` tags) in `e2e/a11y.spec.ts` and fails CI on any violation. That same spec adds machine checks for keyboard operability, Arabic RTL, `prefers-reduced-motion`, and 320px reflow; `src/lib/theme-contrast.test.ts` audits every palette text/background pair against 4.5:1. Lighthouse Accessibility scores **100** on the audited routes. This document states the conformance claim, the full WCAG 2.2 A/AA mapping, and how to verify by hand.

## Conformance statement

StadiumIQ substantially conforms to WCAG 2.2 AA. Automated auditing (axe-core, zero violations) covers every route on every CI run; the notes below document the manual-design decisions automation can't fully verify (keyboard operation of the custom SVG map, screen-reader announcement throttling, RTL).

## Criterion-by-criterion conformance (WCAG 2.2, Level A + AA)

"Supports" = met and, where marked, machine-verified. "N/A" = the content type the criterion governs does not exist in this app (reason given). WCAG 2.2 removed 4.1.1 Parsing, so it is omitted. New-in-2.2 criteria are marked ⁿ.

| SC          | Level | Criterion                         | Status            | How met / why N/A                                                                                                                                                |
| ----------- | ----- | --------------------------------- | ----------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1.1.1       | A     | Non-text Content                  | Supports          | SVG plan: decorative shapes `aria-hidden`, each zone a data-rich `aria-label`; all icons `aria-hidden` beside text                                               |
| 1.2.1–1.2.5 | A/AA  | Time-based Media                  | N/A               | No pre-recorded or live audio/video; generated media (if any) is decorative with text equivalents                                                                |
| 1.3.1       | A     | Info & Relationships              | Supports          | Landmarks (`header`/`nav`/`main`/`section[aria-labelledby]`), real `<table>` queue board + data-table, `<ol>` directions, labelled controls                      |
| 1.3.2       | A     | Meaningful Sequence               | Supports          | DOM order matches visual order; RTL via logical properties preserves sequence (`e2e/a11y.spec.ts` RTL)                                                           |
| 1.3.3       | A     | Sensory Characteristics           | Supports          | Instructions never rely on shape/position/color alone (e.g. "trending up" text, not just an arrow)                                                               |
| 1.3.4       | AA    | Orientation                       | Supports          | No orientation lock; layout reflows in portrait and landscape                                                                                                    |
| 1.3.5       | AA    | Identify Input Purpose            | Supports          | Login inputs use `autocomplete="username"` / `current-password`                                                                                                  |
| 1.4.1       | A     | Use of Color                      | Supports          | Heat buckets pair color **+ pattern + numeric %**; status never color-only (`src/lib/heatScale.ts`)                                                              |
| 1.4.2       | A     | Audio Control                     | N/A               | No auto-playing audio                                                                                                                                            |
| 1.4.3       | AA    | Contrast (Minimum)                | Supports (tested) | Every rendered pair ≥4.5:1 in **both light and dark themes** — axe on every route in both themes + `src/lib/theme-contrast.test.ts` palette audit (light + dark) |
| 1.4.4       | AA    | Resize Text                       | Supports (tested) | Reflows to 320px with no horizontal scroll (`e2e/a11y.spec.ts` reflow)                                                                                           |
| 1.4.5       | AA    | Images of Text                    | Supports          | Zero images of text — all real text or hand-drawn SVG                                                                                                            |
| 1.4.10      | AA    | Reflow                            | Supports (tested) | 320px width, no 2D scroll; nav wraps, scroll regions keyboard-focusable (`e2e/a11y.spec.ts`)                                                                     |
| 1.4.11      | AA    | Non-text Contrast                 | Supports          | Focus rings, control borders and icons meet 3:1 (palette audit)                                                                                                  |
| 1.4.12      | AA    | Text Spacing                      | Supports          | Rem-based spacing, no fixed line-height clamps; content tolerates UA text-spacing overrides                                                                      |
| 1.4.13      | AA    | Content on Hover or Focus         | Supports          | No hover-only content; all info is persistent or focus-reachable and dismissible                                                                                 |
| 2.1.1       | A     | Keyboard                          | Supports (tested) | All controls keyboard-operable incl. SVG zones (`role="button"` + Enter/Space) — `e2e/a11y.spec.ts`                                                              |
| 2.1.2       | A     | No Keyboard Trap                  | Supports (tested) | Tab reaches every CTA with no trap (`e2e/a11y.spec.ts` "no trap"); no focus-capturing widgets                                                                    |
| 2.1.4       | A     | Character Key Shortcuts           | N/A               | No single-character shortcuts                                                                                                                                    |
| 2.2.1       | A     | Timing Adjustable                 | N/A               | No time limits on user input; rate-limit responses carry `Retry-After`                                                                                           |
| 2.2.2       | A     | Pause, Stop, Hide                 | Supports          | The only motion (live-pulse, guided demo) respects reduced-motion; the demo has an explicit Stop control                                                         |
| 2.3.1       | A     | Three Flashes                     | Supports          | Nothing flashes; the 2s pulse is a slow opacity fade                                                                                                             |
| 2.3.3       | AA    | Animation from Interactions       | Supports (tested) | `prefers-reduced-motion` collapses all animation/transition (`e2e/a11y.spec.ts`, `globals.css`)                                                                  |
| 2.4.1       | A     | Bypass Blocks                     | Supports          | Localized skip-to-content link, first focusable element (`src/components/SkipLink.tsx`)                                                                          |
| 2.4.2       | A     | Page Titled                       | Supports          | Per-route `metadata` titles under a site template (`src/app/**/page.tsx`)                                                                                        |
| 2.4.3       | A     | Focus Order                       | Supports          | Focus order follows DOM/reading order; skip link first                                                                                                           |
| 2.4.4       | A     | Link Purpose (In Context)         | Supports          | Link text is self-describing ("Open Fan Companion", nav labels)                                                                                                  |
| 2.4.5       | AA    | Multiple Ways                     | Supports          | Landing surface cards + persistent nav + skip link reach every page                                                                                              |
| 2.4.6       | AA    | Headings and Labels               | Supports          | One `<h1>` per page, descriptive headings; every control labelled                                                                                                |
| 2.4.7       | AA    | Focus Visible                     | Supports (tested) | Global 3px ring (cyan on dark), zone shapes draw their own; outline asserted in `e2e/a11y.spec.ts`                                                               |
| 2.4.11ⁿ     | AA    | Focus Not Obscured (Min)          | Supports          | No sticky/overlapping chrome hides the focused element; focus scrolls into view                                                                                  |
| 2.5.1       | A     | Pointer Gestures                  | N/A               | No path-based or multipoint gestures                                                                                                                             |
| 2.5.2       | A     | Pointer Cancellation              | Supports          | Native buttons/links act on the up-event; no down-event actions                                                                                                  |
| 2.5.3       | A     | Label in Name                     | Supports          | Visible labels are contained in accessible names (buttons use their visible text)                                                                                |
| 2.5.4       | A     | Motion Actuation                  | N/A               | No device-motion-actuated features                                                                                                                               |
| 2.5.7ⁿ      | AA    | Dragging Movements                | N/A               | No drag-only operation anywhere (no sliders/reordering)                                                                                                          |
| 2.5.8ⁿ      | AA    | Target Size (Minimum)             | Supports          | Interactive controls ≥44px (`min-h-11`/`h-11 w-11`), well above the 24px floor                                                                                   |
| 3.1.1       | A     | Language of Page                  | Supports (tested) | `<html lang>` tracks the active locale (`e2e/a11y.spec.ts` asserts `lang="ar"`)                                                                                  |
| 3.1.2       | AA    | Language of Parts                 | Supports          | Broadcast translations carry per-locale `lang` + `dir`                                                                                                           |
| 3.2.1       | A     | On Focus                          | Supports          | Focusing a control never changes context                                                                                                                         |
| 3.2.2       | A     | On Input                          | Supports          | The only input-driven context change is the locale `<select>` — expected and labelled                                                                            |
| 3.2.3       | AA    | Consistent Navigation             | Supports          | The fan nav and ops chrome are identical across their routes                                                                                                     |
| 3.2.4       | AA    | Consistent Identification         | Supports          | Icons/labels mean the same thing everywhere (send, acknowledge, etc.)                                                                                            |
| 3.2.6ⁿ      | A     | Consistent Help                   | Supports          | The concierge/assistant entry sits in the same place across fan routes                                                                                           |
| 3.3.1       | A     | Error Identification              | Supports          | Errors are `role="alert"`, text-described, linked via `aria-describedby`                                                                                         |
| 3.3.2       | A     | Labels or Instructions            | Supports          | Every field has a visible `<label>`; placeholders never stand in for labels                                                                                      |
| 3.3.3       | AA    | Error Suggestion                  | Supports          | Errors say what to do ("Wait 42s and retry", "try again")                                                                                                        |
| 3.3.4       | AA    | Error Prevention (Legal/Fin/Data) | N/A               | No legal, financial or data-deletion transactions — the concession checkout is a labelled demo, no payment                                                       |
| 3.3.7ⁿ      | A     | Redundant Entry                   | Supports          | No multi-step flow re-asks for the same information                                                                                                              |
| 3.3.8ⁿ      | AA    | Accessible Authentication (Min)   | Supports          | Email + password with autofill and one-click demo cards; no cognitive puzzle or CAPTCHA                                                                          |
| 4.1.2       | A     | Name, Role, Value                 | Supports          | Native elements + correct ARIA (`aria-pressed`, `role="switch"`+`aria-checked`, `aria-current`)                                                                  |
| 4.1.3       | AA    | Status Messages                   | Supports (tested) | Telemetry/alerts via throttled `aria-live="polite"`, ≤1/30s (`LiveAnnouncer.test.tsx`, `src/components/LiveAnnouncer.tsx`)                                       |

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

## How it's verified

```bash
npm run test:coverage   # includes src/lib/theme-contrast.test.ts (palette ≥4.5:1) + LiveAnnouncer throttle
npm run test:e2e        # e2e/a11y.spec.ts: axe on all 11 routes + keyboard + RTL + reduced-motion + 320px reflow
```

`e2e/a11y.spec.ts` is the authoritative sweep — it fails CI if any route has an axe violation, if the skip link isn't the first focused element with a visible ring, if any landing CTA is unreachable by Tab, if the SVG map isn't operable by Enter, if Arabic doesn't set `dir="rtl"`/`lang="ar"` with a mirrored icon and no clipping, if reduced-motion doesn't collapse the pulse, or if any fan surface scrolls horizontally at 320px.

By hand, with `npm run dev`: tab through `/ops` with no mouse (SVG map included), switch to العربية on `/assistant` and confirm the mirror, zoom to 200%, and toggle OS reduced-motion to confirm the pulse stops.
