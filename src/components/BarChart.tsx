"use client";

/**
 * Hand-rolled horizontal bar chart (zero-dependency, ~1KB). Accessible:
 * the numbers are rendered as real text beside each bar, so the chart is
 * decoration over data, never the only channel.
 */

/** Data for the hand-rolled, dependency-free bar chart. */
export interface BarChartData {
  readonly title: string;
  readonly bars: readonly { readonly label: string; readonly value: number }[];
}

/** Accessible SVG bar chart for copilot answers (no chart library). */
export function BarChart({ data }: { readonly data: BarChartData }) {
  const max = Math.max(1, ...data.bars.map((bar) => bar.value));

  return (
    <div className="flex flex-col gap-1.5">
      {data.bars.map((bar) => (
        <div key={bar.label} className="grid grid-cols-[8rem_1fr_3.5rem] items-center gap-2">
          <span className="truncate text-xs text-cloud-muted">{bar.label}</span>
          <div aria-hidden="true" className="h-3 overflow-hidden rounded-sm bg-ink-soft">
            <div
              className="h-full rounded-sm bg-live"
              style={{ width: `${Math.max(2, (bar.value / max) * 100)}%` }}
            />
          </div>
          <span className="text-end font-mono text-xs tabular-nums">
            {bar.value} {data.title}
          </span>
        </div>
      ))}
    </div>
  );
}
