/**
 * Deterministic seeded PRNG (mulberry32) in a pure-functional shape.
 *
 * State is a plain number threaded through every draw, so the simulation
 * engine can stay side-effect free: same seed → identical telemetry sequence
 * (asserted by prng.test.ts and engine.test.ts).
 */

/** Opaque mulberry32 seed/state, threaded so runs stay reproducible. */
export type RngState = number;

/** Create the initial PRNG state for a seed. */
export function seedRng(seed: number): RngState {
  return seed >>> 0;
}

/** Draw the next float in [0, 1), returning the value and the advanced state. */
export function nextFloat(state: RngState): { value: number; state: RngState } {
  const advanced = (state + 0x6d2b79f5) >>> 0;
  let t = advanced;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  const value = ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  return { value, state: advanced };
}

/** Draw the next float in [min, max). */
export function nextRange(
  state: RngState,
  min: number,
  max: number,
): { value: number; state: RngState } {
  const draw = nextFloat(state);
  return { value: min + draw.value * (max - min), state: draw.state };
}
