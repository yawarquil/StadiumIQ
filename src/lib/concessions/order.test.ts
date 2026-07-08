import { describe, expect, it } from "vitest";
import { createInitialState, tick } from "@/lib/simulation/engine";
import { buildSnapshot } from "@/lib/telemetry/snapshot";
import { CONCESSIONS } from "@/lib/simulation/stadium";
import { cartTotal, orderConfirmationCode, pickupMinutesFor } from "./order";

function snapshotAt(minute: number) {
  let state = createInitialState(2026);
  for (let i = 0; i < minute; i++) state = tick(state);
  return buildSnapshot(state);
}

describe("cartTotal", () => {
  it("sums item prices by quantity", () => {
    expect(
      cartTotal([
        { priceUsd: 14, quantity: 2 },
        { priceUsd: 6, quantity: 1 },
      ]),
    ).toBe(34);
  });

  it("is zero for an empty cart", () => {
    expect(cartTotal([])).toBe(0);
  });
});

describe("pickupMinutesFor", () => {
  it("reflects the stand's live queue wait plus a prep floor", () => {
    const snapshot = snapshotAt(230); // halftime spike — real queues
    const stand = CONCESSIONS[0];
    expect(stand).toBeDefined();
    if (!stand) return;
    const minutes = pickupMinutesFor(stand.id, snapshot);
    expect(minutes).toBeGreaterThanOrEqual(5);
    expect(Number.isFinite(minutes)).toBe(true);
  });

  it("falls back to the prep floor for an unknown stand", () => {
    expect(pickupMinutesFor("stand-x-99", snapshotAt(60))).toBe(5);
  });
});

describe("orderConfirmationCode", () => {
  it("is deterministic and formatted for a stand + sequence", () => {
    expect(orderConfirmationCode("stand-n-1", 1)).toBe(orderConfirmationCode("stand-n-1", 1));
    expect(orderConfirmationCode("stand-n-1", 1)).toMatch(/^[A-Z0-9-]+$/);
    expect(orderConfirmationCode("stand-n-1", 1)).not.toBe(orderConfirmationCode("stand-n-1", 2));
  });
});
