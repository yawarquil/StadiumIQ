import { type TelemetrySnapshot } from "@/lib/telemetry/types";

/**
 * Concession pre-order math. Pure — the demo checkout has NO payment (labeled
 * "Demo order"); this just derives a queue-aware pickup time and a
 * confirmation code. Never renders or implies a real charge.
 */

/** Minimum prep time even at an empty stand. */
const PREP_FLOOR_MINUTES = 5;

/** One line of a concession order: item price and quantity. */
export interface CartLine {
  readonly priceUsd: number;
  readonly quantity: number;
}

/** Total price of a cart in whole dollars. */
export function cartTotal(lines: readonly CartLine[]): number {
  return lines.reduce((sum, line) => sum + line.priceUsd * line.quantity, 0);
}

/** Queue-aware pickup estimate: current stand wait + a prep floor. */
export function pickupMinutesFor(standId: string, snapshot: TelemetrySnapshot): number {
  const stand = snapshot.concessions.find((candidate) => candidate.id === standId);
  if (!stand) return PREP_FLOOR_MINUTES;
  return Math.max(PREP_FLOOR_MINUTES, Math.round(stand.waitMinutes + PREP_FLOOR_MINUTES));
}

/** Deterministic demo confirmation code (no PII, no payment reference). */
export function orderConfirmationCode(standId: string, sequence: number): string {
  const prefix = standId
    .replace(/[^a-z0-9]/gi, "")
    .slice(-3)
    .toUpperCase();
  return `${prefix}-${String(1000 + sequence)}`;
}
