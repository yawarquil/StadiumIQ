/**
 * Queue mathematics shared by the simulation engine and the ops UI.
 * Pure functions; monotonicity and edge cases are pinned by queue.test.ts.
 */

/** Default smoothing factor for arrival-rate estimates. */
export const DEFAULT_EWMA_ALPHA = 0.3;

/** Exponentially-weighted moving average step. */
export function ewma(previous: number, sample: number, alpha: number = DEFAULT_EWMA_ALPHA): number {
  return previous + alpha * (sample - previous);
}

/**
 * Little's Law wait estimate: expected wait = queue length / service rate.
 * A non-positive service rate means the queue cannot drain → Infinity.
 */
export function littlesLawWaitMinutes(queueLength: number, serviceRatePerMin: number): number {
  if (queueLength <= 0) return 0;
  if (serviceRatePerMin <= 0) return Number.POSITIVE_INFINITY;
  return queueLength / serviceRatePerMin;
}

/** Traffic-light status for a gate derived from its occupancy. */
export type GateStatus = "ok" | "busy" | "critical";

/** Status badge thresholds used across the queue board and alerts. */
export function gateStatusFor(waitMinutes: number): GateStatus {
  if (waitMinutes < 5) return "ok";
  if (waitMinutes < 12) return "busy";
  return "critical";
}
