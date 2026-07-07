"use client";

import { type ReactNode } from "react";
import { LiveAnnouncer } from "@/components/LiveAnnouncer";
import { useI18n } from "@/features/i18n/LocaleProvider";
import { useTelemetryStore } from "@/features/telemetry/store";

/** Dark control-room chrome shared by every /ops page. */
export function OpsShell({ children }: { readonly children: ReactNode }) {
  const { dict } = useI18n();

  return (
    <div className="theme-ops flex min-h-dvh flex-col bg-ink font-sans text-cloud">
      <header className="border-b border-edge bg-surface/80">
        <div className="mx-auto flex w-full max-w-7xl flex-wrap items-center justify-between gap-x-6 gap-y-2 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-2.5">
            <span className="text-lg font-black tracking-tight">{dict.common.appName}</span>
            <span className="rounded bg-ink-soft px-1.5 py-0.5 text-[10px] font-extrabold tracking-[0.2em] text-live">
              OPS
            </span>
          </div>
          <SimStatus />
          <div className="flex items-center gap-4">
            <span className="hidden rounded-full border border-edge px-3 py-1 text-xs font-medium text-cloud-muted md:inline">
              {dict.common.simulatedBadge}
            </span>
            <ConnectionBadge />
          </div>
        </div>
      </header>
      <main id="main" className="flex-1 px-4 py-6 sm:px-6">
        {children}
      </main>
      <LiveAnnouncer />
    </div>
  );
}

/** Match period + clock straight from the telemetry stream. */
function SimStatus() {
  const { dict } = useI18n();
  const snapshot = useTelemetryStore((state) => state.snapshot);
  if (!snapshot) return <span className="text-sm text-cloud-muted">{dict.common.loading}</span>;

  const periodLabel = {
    pre: dict.match.preMatch,
    "1H": dict.match.firstHalf,
    HT: dict.match.halftime,
    "2H": dict.match.secondHalf,
    FT: dict.match.fullTime,
  }[snapshot.clock.period];

  return (
    <p className="flex items-baseline gap-2 text-sm">
      <span className="font-semibold">{periodLabel}</span>
      <span className="font-mono text-base font-bold tabular-nums text-gold">
        {snapshot.clock.display}
      </span>
    </p>
  );
}

/** Live / reconnecting / polling indicator for the shared stream. */
function ConnectionBadge() {
  const { dict } = useI18n();
  const connection = useTelemetryStore((state) => state.connection);

  if (connection === "live" || connection === "demo") {
    return (
      <span className="inline-flex items-center gap-2 text-xs font-semibold text-live">
        <span aria-hidden="true" className="live-dot inline-block h-2 w-2 rounded-full bg-live" />
        {connection === "demo" ? dict.common.demoRunning : dict.common.live}
      </span>
    );
  }
  if (connection === "polling") {
    return (
      <span className="inline-flex items-center gap-2 text-xs font-medium text-gold">
        <span aria-hidden="true" className="inline-block h-2 w-2 rounded-full bg-gold" />
        {dict.common.pollingFallback}
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-2 text-xs font-medium text-cloud-muted">
      <span aria-hidden="true" className="inline-block h-2 w-2 rounded-full bg-cloud-muted" />
      {dict.common.reconnecting}
    </span>
  );
}
