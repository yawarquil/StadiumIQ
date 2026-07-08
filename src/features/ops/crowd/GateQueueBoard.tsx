"use client";

import { AlertTriangle, CheckCircle2, CircleDot } from "lucide-react";
import { GATE_IDS } from "@/lib/simulation/stadium";
import { useI18n } from "@/components/i18n/LocaleProvider";
import { zoneDisplayName } from "@/lib/i18n/placeNames";
import { useTelemetryStore } from "@/components/telemetry/store";

/**
 * Per-gate queue board: queue length, throughput, predicted wait, status.
 *
 * Before the first snapshot it renders a same-height skeleton (one row per
 * gate) rather than a shorter placeholder, so the board doesn't grow — and
 * shift the dashboard — when telemetry arrives (CLS ≈ 0).
 */
export function GateQueueBoard() {
  const { dict, locale } = useI18n();
  const gates = useTelemetryStore((state) => state.snapshot?.gates);

  return (
    <section aria-labelledby="queues-heading" className="flex flex-col gap-3">
      <h2 id="queues-heading" className="text-lg font-bold tracking-tight">
        {dict.ops.queuesHeading}
      </h2>
      <div
        tabIndex={0}
        role="region"
        aria-label={dict.ops.gateQueueBoard}
        aria-busy={!gates}
        className="overflow-x-auto rounded-lg border border-edge"
      >
        <table className="w-full border-collapse text-sm">
          <caption className="sr-only">{dict.ops.gateQueueBoard}</caption>
          <thead>
            <tr className="border-b border-edge bg-surface text-start text-xs uppercase tracking-wider text-cloud-muted">
              <th scope="col" className="px-2.5 py-2 font-semibold">
                {dict.ops.gateColumn}
              </th>
              <th scope="col" className="px-2.5 py-2 font-semibold">
                {dict.ops.queueColumn}
              </th>
              <th scope="col" className="px-2.5 py-2 font-semibold">
                {dict.ops.throughputColumn}
              </th>
              <th scope="col" className="px-2.5 py-2 font-semibold">
                {dict.ops.waitColumn}
              </th>
              <th scope="col" className="px-2.5 py-2 font-semibold">
                {dict.ops.statusColumn}
              </th>
            </tr>
          </thead>
          <tbody>
            {gates
              ? gates.map((gate) => (
                  <tr key={gate.id} className="border-b border-edge/60 last:border-b-0">
                    <th scope="row" className="px-2.5 py-2 text-start font-semibold">
                      {zoneDisplayName(dict, gate.id)}
                    </th>
                    <td className="px-2.5 py-2 font-mono tabular-nums">
                      {gate.queueLength.toLocaleString(locale)}
                    </td>
                    <td className="px-2.5 py-2 font-mono tabular-nums">
                      {gate.throughputPerMin}/{dict.common.minutesShort}
                    </td>
                    <td className="px-2.5 py-2 font-mono tabular-nums">
                      {gate.predictedWaitMinutes.toLocaleString(locale)} {dict.common.minutesShort}
                    </td>
                    <td className="px-2.5 py-2">
                      <GateStatusBadge status={gate.status} />
                    </td>
                  </tr>
                ))
              : GATE_IDS.map((id) => (
                  <tr key={id} className="border-b border-edge/60 last:border-b-0">
                    <th scope="row" className="px-2.5 py-2 text-start font-semibold">
                      {zoneDisplayName(dict, id)}
                    </th>
                    <td className="px-2.5 py-2 font-mono tabular-nums text-cloud-muted">—</td>
                    <td className="px-2.5 py-2 font-mono tabular-nums text-cloud-muted">—</td>
                    <td className="px-2.5 py-2 font-mono tabular-nums text-cloud-muted">—</td>
                    <td className="px-2.5 py-2">
                      <span className="inline-flex items-center gap-1.5 rounded-full border border-edge px-2.5 py-0.5 text-xs font-semibold text-cloud-muted">
                        <CircleDot size={13} aria-hidden="true" />
                        {dict.common.loading}
                      </span>
                    </td>
                  </tr>
                ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

function GateStatusBadge({ status }: { readonly status: "ok" | "busy" | "critical" }) {
  const { dict } = useI18n();
  if (status === "ok") {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-800 bg-emerald-950 px-2.5 py-0.5 text-xs font-semibold text-emerald-300">
        <CheckCircle2 size={13} aria-hidden="true" />
        {dict.common.statusOk}
      </span>
    );
  }
  if (status === "busy") {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-800 bg-amber-950 px-2.5 py-0.5 text-xs font-semibold text-amber-300">
        <CircleDot size={13} aria-hidden="true" />
        {dict.common.statusBusy}
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full border border-red-800 bg-red-950 px-2.5 py-0.5 text-xs font-semibold text-red-300">
      <AlertTriangle size={13} aria-hidden="true" />
      {dict.common.statusCritical}
    </span>
  );
}
