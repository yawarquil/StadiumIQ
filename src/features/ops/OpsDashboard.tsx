"use client";

import { useI18n } from "@/components/i18n/LocaleProvider";
import { AlertFeed } from "@/features/ops/crowd/AlertFeed";
import { CrowdPanel } from "@/features/ops/crowd/CrowdPanel";
import { GateQueueBoard } from "@/features/ops/crowd/GateQueueBoard";
import { HandoverCard } from "@/features/ops/HandoverCard";

/**
 * The Ops Command Center dashboard: density map, queue board, alert feed.
 *
 * The full grid renders immediately — the SVG map (fixed viewBox) draws its
 * chrome with neutral zones and the queue board shows a same-height skeleton
 * until the first telemetry snapshot arrives — so nothing shifts when data
 * lands (CLS ≈ 0). Every panel is individually null-safe.
 */
export function OpsDashboard() {
  const { dict } = useI18n();

  return (
    <div className="mx-auto w-full max-w-7xl">
      <h1 className="mb-6 text-2xl font-black tracking-tight">{dict.ops.dashboardTitle}</h1>
      <div className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,29rem)]">
        <CrowdPanel />
        <div className="flex flex-col gap-10">
          <GateQueueBoard />
          <AlertFeed />
          <HandoverCard />
        </div>
      </div>
    </div>
  );
}
