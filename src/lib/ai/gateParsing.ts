/**
 * Localized "gate" reference parsing, shared by the concierge (mockProvider)
 * and the PA studio (announce).
 *
 * Both features spot a referenced gate by matching the word "gate" — in any of
 * the app's locales — followed by a letter A–H. Keeping the single alternation
 * here stops the two copies from drifting: the PA studio previously omitted the
 * Arabic form (بوابة) that the concierge already recognized, so an Arabic draft
 * silently lost its gate letter.
 */

/** The word "gate" across the supported locales (en, es, fr, de, pt, ar). */
const GATE_WORD_ALTERNATION = "gate|puerta|porte|tor|portão|بوابة";

/**
 * A regex matching a localized gate word followed by a gate letter A–H, with
 * the letter captured in group 1. A fresh instance is returned on every call
 * so callers own any `lastIndex` state — safe with both `.exec` (single match,
 * default `"i"`) and `.matchAll` (pass `"gi"`).
 */
export function gateReferencePattern(flags = "i"): RegExp {
  return new RegExp(`(?:${GATE_WORD_ALTERNATION})\\s*([a-h])\\b`, flags);
}
