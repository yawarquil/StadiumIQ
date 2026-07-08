"use client";

import { useMemo, useRef, useState } from "react";
import { Clock, Minus, Plus, ShoppingBag } from "lucide-react";
import { formatMessage } from "@/lib/i18n";
import { cartTotal, orderConfirmationCode, pickupMinutesFor } from "@/lib/concessions/order";
import { CONCESSIONS, type Dietary, type MenuItem } from "@/lib/simulation/stadium";
import { useI18n } from "@/features/i18n/LocaleProvider";
import { useTelemetryStore } from "@/features/telemetry/store";

/**
 * Concession pre-order. Queue-aware pickup times come from live telemetry.
 * Checkout is explicitly a DEMO — labeled "Demo order — no real payment",
 * never a payment form.
 */
export function ConcessionsPanel() {
  const { dict } = useI18n();
  const snapshot = useTelemetryStore((state) => state.snapshot);
  const [standId, setStandId] = useState<string>(CONCESSIONS[0]?.id ?? "");
  const [cart, setCart] = useState<Record<string, number>>({});
  const [confirmation, setConfirmation] = useState<{ code: string; minutes: number } | null>(null);
  const orderSeq = useRef(0);

  const stand = useMemo(
    () => CONCESSIONS.find((candidate) => candidate.id === standId) ?? CONCESSIONS[0],
    [standId],
  );

  const pickupMinutes = snapshot && stand ? pickupMinutesFor(stand.id, snapshot) : null;

  const lines = useMemo(() => {
    if (!stand) return [];
    return stand.menu
      .filter((item) => (cart[item.id] ?? 0) > 0)
      .map((item) => ({ item, quantity: cart[item.id] ?? 0 }));
  }, [stand, cart]);

  const total = cartTotal(
    lines.map((line) => ({ priceUsd: line.item.priceUsd, quantity: line.quantity })),
  );

  const adjust = (itemId: string, delta: number): void => {
    setConfirmation(null);
    setCart((current) => {
      const next = Math.max(0, (current[itemId] ?? 0) + delta);
      return { ...current, [itemId]: next };
    });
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

  if (!stand) return null;

  return (
    <div className="mx-auto flex w-full max-w-4xl flex-col gap-6">
      <header className="flex flex-col gap-1">
        <h1 className="text-3xl font-black tracking-tight text-ink">{dict.food.title}</h1>
        <p className="text-base text-zinc-700">{dict.food.subtitle}</p>
      </header>

      <div className="flex flex-col gap-1.5">
        <label htmlFor="stand-select" className="text-sm font-semibold text-ink">
          {dict.food.browseByStand}
        </label>
        <select
          id="stand-select"
          value={standId}
          onChange={(event) => {
            setStandId(event.target.value);
            setCart({});
            setConfirmation(null);
          }}
          className="min-h-11 rounded-lg border border-zinc-300 bg-white px-3 text-sm text-ink"
        >
          {CONCESSIONS.map((candidate) => (
            <option key={candidate.id} value={candidate.id}>
              {candidate.name}
            </option>
          ))}
        </select>
      </div>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,20rem)]">
        <section aria-labelledby="menu-heading" className="flex flex-col gap-3">
          <div className="flex items-center justify-between">
            <h2 id="menu-heading" className="text-lg font-bold text-ink">
              {dict.food.menuHeading}
            </h2>
            {pickupMinutes !== null && (
              <span className="flex items-center gap-1.5 text-sm font-medium text-pitch">
                <Clock size={14} aria-hidden="true" />
                {formatMessage(dict.food.pickupTime, { minutes: pickupMinutes })}
              </span>
            )}
          </div>
          <ul className="flex flex-col gap-2">
            {stand.menu.map((item) => (
              <MenuRow
                key={item.id}
                item={item}
                quantity={cart[item.id] ?? 0}
                onAdd={() => {
                  adjust(item.id, 1);
                }}
                onRemove={() => {
                  adjust(item.id, -1);
                }}
              />
            ))}
          </ul>
        </section>

        <aside aria-labelledby="cart-heading" className="flex flex-col gap-3">
          <h2 id="cart-heading" className="text-lg font-bold text-ink">
            {dict.food.cart}
          </h2>
          {lines.length === 0 ? (
            <p className="rounded-lg border border-zinc-200 bg-white px-4 py-6 text-center text-sm text-zinc-600">
              {dict.food.cartEmpty}
            </p>
          ) : (
            <div className="flex flex-col gap-2 rounded-lg border border-zinc-200 bg-white p-4">
              <ul className="flex flex-col gap-1.5 text-sm">
                {lines.map((line) => (
                  <li key={line.item.id} className="flex justify-between gap-2">
                    <span>
                      {line.quantity}× {line.item.name}
                    </span>
                    <span className="font-mono tabular-nums">
                      ${line.item.priceUsd * line.quantity}
                    </span>
                  </li>
                ))}
              </ul>
              <div className="flex justify-between border-t border-zinc-200 pt-2 font-semibold">
                <span>{dict.food.total}</span>
                <span className="font-mono tabular-nums">${total}</span>
              </div>
              <button
                type="button"
                onClick={placeOrder}
                className="mt-1 flex min-h-11 items-center justify-center gap-2 rounded-lg bg-pitch px-4 text-sm font-bold text-white"
              >
                <ShoppingBag size={16} aria-hidden="true" />
                {dict.food.placeOrder}
              </button>
              <p className="text-center text-xs font-medium text-amber-700">
                {dict.food.demoOrderLabel}
              </p>
            </div>
          )}

          {confirmation && (
            <div
              role="status"
              className="flex flex-col gap-1 rounded-lg border border-emerald-300 bg-emerald-50 px-4 py-3 text-sm"
            >
              <p className="font-bold text-emerald-900">
                {formatMessage(dict.food.orderConfirmed, { code: confirmation.code })}
              </p>
              <p className="text-emerald-800">
                {formatMessage(dict.food.orderPickup, {
                  stand: stand.name,
                  minutes: confirmation.minutes,
                })}
              </p>
              <p className="text-xs font-medium text-emerald-700">{dict.food.demoOrderLabel}</p>
            </div>
          )}
        </aside>
      </div>
    </div>
  );
}

function MenuRow({
  item,
  quantity,
  onAdd,
  onRemove,
}: {
  readonly item: MenuItem;
  readonly quantity: number;
  readonly onAdd: () => void;
  readonly onRemove: () => void;
}) {
  const { dict } = useI18n();
  const dietaryLabel: Record<Dietary, string> = {
    halal: dict.food.dietaryHalal,
    vegetarian: dict.food.dietaryVegetarian,
    vegan: dict.food.dietaryVegan,
  };

  return (
    <li className="flex items-center justify-between gap-3 rounded-lg border border-zinc-200 bg-white px-4 py-2.5">
      <div className="flex flex-col gap-0.5">
        <span className="text-sm font-medium text-ink">{item.name}</span>
        <span className="flex items-center gap-2 text-xs text-zinc-600">
          <span className="font-mono">${item.priceUsd}</span>
          {item.dietary.map((tag) => (
            <span key={tag} className="rounded-full bg-pitch/10 px-2 py-0.5 font-medium text-pitch">
              {dietaryLabel[tag]}
            </span>
          ))}
        </span>
      </div>
      <div className="flex items-center gap-2">
        {quantity > 0 && (
          <>
            <button
              type="button"
              aria-label={formatMessage(dict.food.removeItem, { item: item.name })}
              onClick={onRemove}
              className="flex h-11 w-11 items-center justify-center rounded-lg border border-zinc-300 text-ink"
            >
              <Minus size={16} aria-hidden="true" />
            </button>
            <span className="w-5 text-center font-mono text-sm tabular-nums">{quantity}</span>
          </>
        )}
        <button
          type="button"
          aria-label={formatMessage(dict.food.addItem, { item: item.name })}
          onClick={onAdd}
          className="flex h-11 w-11 items-center justify-center rounded-lg bg-ink text-white"
        >
          <Plus size={16} aria-hidden="true" />
        </button>
      </div>
    </li>
  );
}
