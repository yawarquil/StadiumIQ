"use client";

import { useI18n } from "@/features/i18n/LocaleProvider";
import { AlertFeed } from "@/features/crowd/AlertFeed";
import { CrowdPanel } from "@/features/crowd/CrowdPanel";
import { GateQueueBoard } from "@/features/crowd/GateQueueBoard";
import { HandoverCard } from "@/features/ops/HandoverCard";
import { useTelemetryStore } from "@/features/telemetry/store";

/** The Ops Command Center dashboard: density map, queue board, alert feed. */
export function OpsDashboard() {
  const { dict } = useI18n();
  const hasData = useTelemetryStore((state) => state.snapshot !== null);

  return (
    <div className="mx-auto w-full max-w-7xl">
      <h1 className="mb-6 text-2xl font-black tracking-tight">{dict.ops.dashboardTitle}</h1>
      {!hasData ? (
        <p
          aria-busy="true"
          className="rounded-lg border border-edge bg-surface px-4 py-10 text-center text-cloud-muted"
        >
          {dict.common.reconnecting}
        </p>
      ) : (
        <div className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,29rem)]">
          <CrowdPanel />
          <div className="flex flex-col gap-10">
            <GateQueueBoard />
            <AlertFeed />
            <HandoverCard />
          </div>
        </div>
      )}
    </div>
  );
}
