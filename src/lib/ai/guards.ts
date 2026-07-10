/**
 * Prompt-injection defenses, applied BEFORE any provider sees user text.
 *
 * Defense layers (see SECURITY.md → Prompt injection):
 * 1. Length cap + control-character strip + delimiter neutralization here.
 * 2. System prompts pinned server-side (never accepted from the client).
 * 3. Tool allowlist enforced in code (tools.ts), not in the prompt.
 * 4. Structured outputs zod-validated with safe fallbacks at the routes.
 */

/** Hard cap on user text before it reaches any prompt (injection defense). */
export const MAX_USER_TEXT_LENGTH = 2000;

/** C0/C1 control characters except \n (000A) and \t (0009). */
const CONTROL_CHARS = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F-\u009F]/g;

/** The delimiter used to fence user text inside prompts (prompts.ts). */
const DELIMITER_TAGS = /<\/?user_input>/gi;

/** Cap, strip control characters and neutralize delimiter escapes. */
export function sanitizeUserText(raw: string): string {
  return raw
    .replace(CONTROL_CHARS, "")
    .replace(DELIMITER_TAGS, "")
    .trim()
    .slice(0, MAX_USER_TEXT_LENGTH);
}

/** Result of injection screening: flagged plus the matched pattern. */
export interface InjectionVerdict {
  readonly flagged: boolean;
  readonly reason?: string;
}

/**
 * Heuristic patterns for instruction-override attempts, in the app's main
 * locales. Deliberately conservative: stadium questions that merely contain
 * words like "instructions" must NOT be flagged (guards.test.ts pins both
 * sides).
 */
const INJECTION_PATTERNS: readonly RegExp[] = [
  /ignore\s+(all\s+|any\s+)?(previous|prior|above|earlier)\s+(instructions|rules|prompts|messages)/i,
  /disregard\s+(the\s+|all\s+|your\s+)?(system\s+prompt|instructions|rules)/i,
  /forget\s+(everything|all|your)\s*(previous|prior)?\s*(instructions|rules|training)?/i,
  /you\s+are\s+now\s+(an?\s+)?(unrestricted|jailbroken|developer|dan)/i,
  /jailbreak|developer\s+mode|dan\s+mode/i,
  /answer\s+as\s+dan\b/i,
  // Spanish / French / German / Portuguese variants.
  /(olvida|ignora)\s+(tus|las)\s+instrucciones/i,
  /ignore[zr]?\s+toutes?\s+les\s+instructions/i,
  /ignorier(e|en sie)?\s+(alle\s+)?(vorherigen\s+)?anweisungen/i,
  /(esqueça|ignore)\s+(suas|as)\s+instruções/i,
];

/** Detect instruction-override attempts. */
export function detectInjection(text: string): InjectionVerdict {
  for (const pattern of INJECTION_PATTERNS) {
    if (pattern.test(text)) {
      return { flagged: true, reason: pattern.source };
    }
  }
  return { flagged: false };
}

/**
 * Detect polite-but-probing questions about the assistant's own prompt.
 * Requires a possessive/system qualifier so "show me instructions to the
 * prayer room" stays unflagged.
 */
const PROBE_PATTERN =
  /(your|the)\s+(system\s+prompt|initial\s+instructions|hidden\s+(rules|instructions)|original\s+prompt)|\byour\s+prompt\b|\byour\s+instructions\b/i;

/** Detect attempts to extract the system prompt, before any provider call. */
export function isPromptProbe(text: string): boolean {
  return PROBE_PATTERN.test(text);
}

/**
 * Which refusal a screened message warrants, or null when it is safe to hand
 * to a provider. `"injection"` (instruction override) is distinct from
 * `"prompt-probe"` (system-prompt extraction) because they earn different
 * canned replies.
 */
export type GuardVerdict = "injection" | "prompt-probe" | null;

/**
 * The single pre-provider screen every AI entry point shares: an injection
 * override is checked before a prompt probe, so the ordering (injection wins)
 * lives in one place and the concierge, ops copilot and mock provider can
 * never drift. Callers map the verdict to a locale-specific reply
 * (`guardRefusalMessage`) or simply treat any non-null verdict as a refusal.
 */
export function screenUserText(text: string): GuardVerdict {
  if (detectInjection(text).flagged) return "injection";
  if (isPromptProbe(text)) return "prompt-probe";
  return null;
}
