import { describe, expect, it } from "vitest";
import { ewma, gateStatusFor, littlesLawWaitMinutes } from "./queue";

describe("ewma", () => {
  it("moves the estimate toward the sample", () => {
    const next = ewma(10, 20, 0.3);
    expect(next).toBeCloseTo(13);
  });

  it("returns the sample when alpha is 1 and the previous value when alpha is 0", () => {
    expect(ewma(10, 20, 1)).toBe(20);
    expect(ewma(10, 20, 0)).toBe(10);
  });

  it("uses a sane default alpha", () => {
    const next = ewma(0, 100);
    expect(next).toBeGreaterThan(0);
    expect(next).toBeLessThan(100);
  });
});

describe("littlesLawWaitMinutes", () => {
  it("computes wait = queue length / service rate", () => {
    expect(littlesLawWaitMinutes(120, 60)).toBe(2);
  });

  it("is monotonic: a longer queue never waits less", () => {
    let previous = -1;
    for (let queue = 0; queue <= 500; queue += 25) {
      const wait = littlesLawWaitMinutes(queue, 55);
      expect(wait).toBeGreaterThanOrEqual(previous);
      previous = wait;
    }
  });

  it("returns Infinity when the service rate is zero or negative", () => {
    expect(littlesLawWaitMinutes(10, 0)).toBe(Number.POSITIVE_INFINITY);
    expect(littlesLawWaitMinutes(10, -5)).toBe(Number.POSITIVE_INFINITY);
  });

  it("returns zero wait for an empty queue", () => {
    expect(littlesLawWaitMinutes(0, 60)).toBe(0);
  });
});

describe("gateStatusFor", () => {
  it("classifies waits: <5 ok, <12 busy, otherwise critical", () => {
    expect(gateStatusFor(0)).toBe("ok");
    expect(gateStatusFor(4.9)).toBe("ok");
    expect(gateStatusFor(5)).toBe("busy");
    expect(gateStatusFor(11.9)).toBe("busy");
    expect(gateStatusFor(12)).toBe("critical");
    expect(gateStatusFor(Number.POSITIVE_INFINITY)).toBe("critical");
  });
});
