import { describe, expect, it } from "vitest";
import { nextFloat, nextRange, seedRng } from "./prng";

describe("seeded PRNG (mulberry32)", () => {
  it("produces an identical sequence for the same seed", () => {
    const sequence = (seed: number): number[] => {
      let state = seedRng(seed);
      const values: number[] = [];
      for (let i = 0; i < 10; i++) {
        const next = nextFloat(state);
        values.push(next.value);
        state = next.state;
      }
      return values;
    };

    expect(sequence(2026)).toEqual(sequence(2026));
  });

  it("produces different sequences for different seeds", () => {
    const a = nextFloat(seedRng(1));
    const b = nextFloat(seedRng(2));

    expect(a.value).not.toBe(b.value);
  });

  it("keeps every value in [0, 1)", () => {
    let state = seedRng(42);
    for (let i = 0; i < 1000; i++) {
      const next = nextFloat(state);
      expect(next.value).toBeGreaterThanOrEqual(0);
      expect(next.value).toBeLessThan(1);
      state = next.state;
    }
  });

  it("advances state so consecutive draws differ", () => {
    const first = nextFloat(seedRng(7));
    const second = nextFloat(first.state);

    expect(first.state).not.toBe(seedRng(7));
    expect(second.value).not.toBe(first.value);
  });

  it("maps nextRange into [min, max)", () => {
    let state = seedRng(99);
    for (let i = 0; i < 200; i++) {
      const next = nextRange(state, -2, 3);
      expect(next.value).toBeGreaterThanOrEqual(-2);
      expect(next.value).toBeLessThan(3);
      state = next.state;
    }
  });
});
