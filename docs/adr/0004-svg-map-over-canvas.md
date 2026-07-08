# ADR 0004 — Hand-drawn SVG stadium map over canvas

**Status:** Accepted

## Context

The Ops crowd view needs a stadium plan (bowl, 8 gates, 4 concourses, amenities) with a live density heatmap. It must be keyboard-operable, screen-reader friendly, color-blind safe, and cheap to ship.

## Decision

Render the plan as **hand-drawn SVG** (geometry computed in `src/features/crowd/mapGeometry.ts`, one `ZoneShape` component per zone) rather than `<canvas>` or an image/tile map. No image assets at all.

## Consequences

- **Accessible for free:** each zone is real DOM — a `role="button"`, `tabindex="0"`, focusable element with a data-rich `aria-label` and a visible focus ring. A canvas would need a parallel accessibility tree built by hand.
- **Color-blind safe:** heat buckets add SVG `<pattern>` overlays (dots/hatch) and a numeric % label on top of color.
- **Efficient & selective:** each shape subscribes to its own store slice, so a tick repaints only changed zones; SVG is tiny and needs no image payload (helps the JS/CLS budget).
- **Cost:** manual polar-coordinate geometry math, and SVG would struggle at tens of thousands of nodes — irrelevant at 16 zones + amenity markers.
