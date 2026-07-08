import { z } from "zod";

/**
 * Incident triage: severity, category confirmation, one-line summary,
 * suggested actions and duplicate detection.
 *
 * `mockTriage` is the deterministic rule engine used in offline mode AND as
 * the safe fallback whenever Gemini's structured output fails validation —
 * so triage always returns a schema-valid object. Dedup is a pure
 * token-overlap similarity, unit-tested in triage.test.ts.
 */

/** The fixed incident taxonomy staff and volunteers report against. */
export const INCIDENT_CATEGORIES = [
  "medical",
  "security",
  "crowd",
  "facility",
  "lost-found",
  "other",
] as const;
/** One incident category from the fixed taxonomy. */
export type IncidentCategory = (typeof INCIDENT_CATEGORIES)[number];

/** Lifecycle state of a logged incident. */
export type IncidentStatus = "open" | "acknowledged" | "resolved";
/** Whether an incident was filed by ops or a volunteer. */
export type IncidentSource = "ops" | "volunteer";

/** A raw incident report before AI triage is attached. */
export interface IncidentRecord {
  readonly id: string;
  readonly category: IncidentCategory;
  readonly zoneId: string;
  readonly description: string;
  /** Sim minute when reported. */
  readonly createdMinute: number;
  readonly source: IncidentSource;
  readonly status: IncidentStatus;
}

/** Runtime guard for triage output (Gemini's or the rule engine's). */
export const triageResultSchema = z.strictObject({
  severity: z.enum(["P1", "P2", "P3", "P4"]),
  category: z.enum(INCIDENT_CATEGORIES),
  summary: z.string().min(5).max(140),
  actions: z.array(z.string().min(5)).min(2).max(3),
  duplicateOf: z.string().nullable(),
});

/** AI triage verdict: severity, category, actions and duplicate link. */
export type TriageResult = z.infer<typeof triageResultSchema>;

// ---------------------------------------------------------------------------
// Duplicate detection
// ---------------------------------------------------------------------------

const STOPWORDS = new Set([
  "the",
  "a",
  "an",
  "of",
  "and",
  "at",
  "in",
  "on",
  "near",
  "by",
  "to",
  "is",
  "are",
  "was",
  "again",
  "very",
]);

function tokenize(text: string): Set<string> {
  return new Set(
    text
      .toLowerCase()
      .split(/[^\p{L}\p{N}]+/u)
      .filter((token) => token.length > 1 && !STOPWORDS.has(token)),
  );
}

/** Jaccard similarity over stopword-filtered tokens (0..1). */
export function tokenOverlap(a: string, b: string): number {
  const tokensA = tokenize(a);
  const tokensB = tokenize(b);
  if (tokensA.size === 0 || tokensB.size === 0) return 0;
  let intersection = 0;
  for (const token of tokensA) {
    if (tokensB.has(token)) intersection += 1;
  }
  const union = tokensA.size + tokensB.size - intersection;
  return intersection / union;
}

/**
 * Natural rephrasings of one incident ("crowd pushing at the east gate" vs
 * "crowd pushing badly near the east gate") land around 0.45 Jaccard, so the
 * threshold sits just below that; unrelated reports score near 0.
 */
const DUPLICATE_SIMILARITY = 0.4;
const DUPLICATE_WINDOW_MINUTES = 15;

/**
 * A report is a likely duplicate when a same-zone incident within the last
 * 15 sim-minutes reads ≥40% similar. Returns the original's id or null.
 */
export function isDuplicateIncident(
  candidate: IncidentRecord,
  existing: readonly IncidentRecord[],
): string | null {
  for (const other of existing) {
    if (other.id === candidate.id) continue;
    if (other.zoneId !== candidate.zoneId) continue;
    if (candidate.createdMinute - other.createdMinute > DUPLICATE_WINDOW_MINUTES) continue;
    if (tokenOverlap(candidate.description, other.description) >= DUPLICATE_SIMILARITY) {
      return other.id;
    }
  }
  return null;
}

// ---------------------------------------------------------------------------
// Severity + category rules
// ---------------------------------------------------------------------------

const P1_PATTERN =
  /unconscious|not breathing|cardiac|heart attack|seizure|stampede|crush|weapon|gun|knife|fire\b|explosion|collapse[ds]?\b/i;
const P2_PATTERN =
  /injur|bleeding|fight|assault|smoke|fell|fall\b|broken glass|chest pain|faint|panic|surge|overcrowd/i;
const P4_PATTERN = /lost (a |my |his |her )?(wallet|phone|bag|keys|item|jacket)|left behind/i;

const MEDICAL_PATTERN =
  /unconscious|breathing|cardiac|seizure|injur|bleeding|chest pain|faint|medical|paramedic|collapse/i;
const SECURITY_PATTERN = /weapon|gun|knife|fight|assault|threat|suspicious|intru/i;
const CROWD_PATTERN = /crowd|crush|surge|stampede|overcrowd|queue|push/i;
const FACILITY_PATTERN = /leak|flood|broken|faucet|door|light|power|spill|elevator|escalator/i;

function confirmCategory(declared: IncidentCategory, description: string): IncidentCategory {
  if (MEDICAL_PATTERN.test(description)) return "medical";
  if (SECURITY_PATTERN.test(description)) return "security";
  if (declared !== "other") return declared;
  if (CROWD_PATTERN.test(description)) return "crowd";
  if (FACILITY_PATTERN.test(description)) return "facility";
  return declared;
}

function severityFor(category: IncidentCategory, description: string): TriageResult["severity"] {
  if (P1_PATTERN.test(description)) return "P1";
  if (category === "lost-found" || P4_PATTERN.test(description)) return "P4";
  if (P2_PATTERN.test(description) || category === "medical" || category === "security") {
    return "P2";
  }
  return "P3";
}

const ACTIONS: Readonly<Record<IncidentCategory, readonly string[]>> = {
  medical: [
    "Dispatch the nearest first-aid team to the zone",
    "Clear a corridor for responders and keep bystanders back",
    "Alert the stadium medical coordinator",
  ],
  security: [
    "Send the closest security pair to assess",
    "Put the control room camera on the zone",
    "Prepare a police handover if the threat is confirmed",
  ],
  crowd: [
    "Slow inflow into the affected zone at the feeder points",
    "Open the adjacent overflow route and sign it",
    "Announce calm guidance over the local PA",
  ],
  facility: [
    "Notify facilities maintenance with the exact location",
    "Cordon the hazard and place wet-floor signage",
    "Log a follow-up check for the next round",
  ],
  "lost-found": [
    "Log the item description at Gate E Lost & Found",
    "Ask the fan to leave contact details",
  ],
  other: [
    "Send a steward to verify and reclassify",
    "Keep the reporter available for follow-up questions",
  ],
};

/** Deterministic triage used in mock mode and as the Gemini fallback. */
export function mockTriage(
  report: IncidentRecord,
  existing: readonly IncidentRecord[],
): TriageResult {
  const category = confirmCategory(report.category, report.description);
  const severity = severityFor(category, report.description);
  const cleaned = report.description.replace(/\s+/g, " ").trim();
  const summary = `[${report.zoneId}] ${cleaned}`.slice(0, 140);
  const actions = [...ACTIONS[category].slice(0, severity === "P1" ? 3 : 2)];
  if (severity === "P1" && actions.length < 3) {
    actions.push("Escalate to the venue duty manager immediately");
  }

  return {
    severity,
    category,
    summary,
    actions,
    duplicateOf: isDuplicateIncident(report, existing),
  };
}
