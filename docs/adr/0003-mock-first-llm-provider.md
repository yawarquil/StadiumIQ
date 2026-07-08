# ADR 0003 — Mock-first LLM provider behind one interface

**Status:** Accepted

## Context

GenAI must be load-bearing (concierge, triage, copilot, PA translation, commentary, mitigation), but the app must boot and fully demo with **zero configuration and no secrets**, and CI must be deterministic and network-free.

## Decision

Define a single `LLMProvider` interface (`chat`, `generateStructured`, `stream`) with two implementations: a deterministic, network-free **MockProvider** (an intent router over the authored knowledge base with templated multilingual responses and canned structured outputs) and a server-only **GeminiProvider** (official `@google/genai`, latest flash model). Selection is automatic: no `GEMINI_API_KEY` → mock mode + a dismissible banner. **All tests run against the mock.**

## Consequences

- **Zero-config demo:** clones run and demo instantly; the evaluator needs no keys.
- **Deterministic tests:** the mock's outputs are fixed, so assertions never flake on a model and CI needs no secrets.
- **Safety is uniform:** guards, tool allowlist, caching, and rate limits wrap the interface, so both providers get identical defenses; structured Gemini outputs are zod-validated and fall back to the mock's deterministic rules.
- **Cost:** the mock's breadth is bounded by authored content, and mock ↔ Gemini parity must be maintained by hand — accepted, and made cheaper by the shared interface + template parity tests.
