# ADR 0009 — Canonical English key-tree with parity-tested locale dictionaries

**Status:** Accepted

## Context

The brief requires six languages (en/es/fr/ar/pt/de) including Arabic RTL, and treats multilingual support as load-bearing across every surface. Ad-hoc translation objects rot: a key added in English silently goes missing in Spanish, a `{placeholder}` gets dropped in one locale and the interpolation breaks only in production, and unused keys accumulate.

## Decision

- **English is the canonical key-tree.** `en.ts` defines the `Dictionary` type; every other locale is typed `: Dictionary`, so a missing or misspelled key is a compile error, not a runtime blank.
- **Parity is a test, not a hope.** `i18n.test.ts` iterates all six locales and asserts every key exists in every locale **and** that every `{placeholder}` token is preserved. The same parity guard covers the mock-provider templates.
- **RTL via CSS logical properties.** Arabic flips through `dir="rtl"` plus logical properties (`start`/`end`, `ms-`/`me-`) and mirrored directional icons — no separate stylesheet.
- **No dead keys.** Unused dictionary keys are treated as dead code and removed (an audit detector keeps the count at zero).

## Consequences

- **Translations cannot silently drift:** the compiler catches missing keys; the test catches placeholder drift across all locales at once.
- **RTL is structural,** so new components are correct in Arabic by default rather than needing per-component right-to-left fixes.
- **Cost:** the six dictionaries plus the knowledge base add ~38 KB to the shared bundle (documented in PERFORMANCE.md) — the price of first-class multilingual support the brief calls for.
