"use client";

import { Minus, Plus } from "lucide-react";
import { formatMessage } from "@/lib/i18n";
import { type Dietary, type MenuItem } from "@/lib/simulation/stadium";
import { useI18n } from "@/components/i18n/LocaleProvider";

/** One menu item with dietary tags and accessible +/- quantity controls. */
export function MenuRow({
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
