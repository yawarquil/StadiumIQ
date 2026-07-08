"use client";

import { useMemo, useRef, useState } from "react";
import { cartTotal, orderConfirmationCode, pickupMinutesFor } from "@/lib/concessions/order";
import { CONCESSIONS, type ConcessionDef, type MenuItem } from "@/lib/simulation/stadium";
import { useTelemetryStore } from "@/components/telemetry/store";

/** A cart line: a menu item and how many were added. */
export interface CartLine {
  readonly item: MenuItem;
  readonly quantity: number;
}

/** The confirmation shown after a demo order is placed (no real payment). */
export interface OrderConfirmation {
  readonly code: string;
  readonly minutes: number;
}

/** Everything the concessions UI needs, so the panel stays presentational. */
export interface ConcessionCart {
  readonly stand: ConcessionDef | undefined;
  readonly standId: string;
  readonly selectStand: (id: string) => void;
  readonly cart: Readonly<Record<string, number>>;
  readonly lines: readonly CartLine[];
  readonly total: number;
  readonly pickupMinutes: number | null;
  readonly confirmation: OrderConfirmation | null;
  readonly adjust: (itemId: string, delta: number) => void;
  readonly placeOrder: () => void;
}

/**
 * Concession-cart state machine, extracted from the panel so the ordering
 * logic (selection, quantities, queue-aware pickup, demo confirmation) is
 * unit-reasonable on its own and the component is pure JSX over this hook.
 */
export function useConcessionCart(): ConcessionCart {
  const snapshot = useTelemetryStore((state) => state.snapshot);
  const [standId, setStandId] = useState<string>(CONCESSIONS[0]?.id ?? "");
  const [cart, setCart] = useState<Record<string, number>>({});
  const [confirmation, setConfirmation] = useState<OrderConfirmation | null>(null);
  const orderSeq = useRef(0);

  const stand = useMemo(
    () => CONCESSIONS.find((candidate) => candidate.id === standId) ?? CONCESSIONS[0],
    [standId],
  );

  const pickupMinutes = snapshot && stand ? pickupMinutesFor(stand.id, snapshot) : null;

  const lines = useMemo<readonly CartLine[]>(() => {
    if (!stand) return [];
    return stand.menu
      .filter((item) => (cart[item.id] ?? 0) > 0)
      .map((item) => ({ item, quantity: cart[item.id] ?? 0 }));
  }, [stand, cart]);

  const total = cartTotal(
    lines.map((line) => ({ priceUsd: line.item.priceUsd, quantity: line.quantity })),
  );

  const selectStand = (id: string): void => {
    setStandId(id);
    setCart({});
    setConfirmation(null);
  };

  const adjust = (itemId: string, delta: number): void => {
    setConfirmation(null);
    setCart((current) => ({ ...current, [itemId]: Math.max(0, (current[itemId] ?? 0) + delta) }));
  };

  const placeOrder = (): void => {
    if (!stand || lines.length === 0) return;
    orderSeq.current += 1;
    setConfirmation({
      code: orderConfirmationCode(stand.id, orderSeq.current),
      minutes: pickupMinutes ?? 5,
    });
    setCart({});
  };

  return {
    stand,
    standId,
    selectStand,
    cart,
    lines,
    total,
    pickupMinutes,
    confirmation,
    adjust,
    placeOrder,
  };
}
