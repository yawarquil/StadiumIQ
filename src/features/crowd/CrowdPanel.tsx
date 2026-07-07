"use client";

import { useState } from "react";
import { Map as MapIcon, Table2 } from "lucide-react";
import { useI18n } from "@/features/i18n/LocaleProvider";
import { trendLabel, zoneDisplayName } from "@/features/i18n/placeNames";
import { useTelemetryStore } from "@/features/telemetry/store";
import { MapLegend } from "./MapLegend";
import { StadiumMap } from "./StadiumMap";
import { ZoneDataTable } from "./ZoneDataTable";

/**
 * Crowd density panel: SVG heatmap with a toggleable data-table alternative
 * (the accessibility-equivalent view) plus a detail card for the selected
 * zone.
 */
export function CrowdPanel() {
  const { dict } = useI18n();
  const [view, setView] = useState<"map" | "table">("map");

  return (
    <section aria-labelledby="crowd-heading" className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 id="crowd-heading" className="text-lg font-bold tracking-tight">
          {dict.ops.mapHeading}
        </h2>
        <div className="flex gap-1 rounded-lg border border-edge bg-surface p-1" role="group">
          <button
            type="button"
            aria-pressed={view === "map"}
            aria-label={dict.a11y.mapAsMap}
            onClick={() => {
              setView("map");
            }}
            className={`flex min-h-11 items-center gap-2 rounded-md px-3 text-sm font-medium transition-colors ${
              view === "map" ? "bg-ink-soft text-cloud" : "text-cloud-muted hover:text-cloud"
            }`}
          >
            <MapIcon size={16} aria-hidden="true" />
            {dict.a11y.mapAsMap}
          </button>
          <button
            type="button"
            aria-pressed={view === "table"}
            aria-label={dict.a11y.mapAsTable}
            onClick={() => {
              setView("table");
            }}
            className={`flex min-h-11 items-center gap-2 rounded-md px-3 text-sm font-medium transition-colors ${
              view === "table" ? "bg-ink-soft text-cloud" : "text-cloud-muted hover:text-cloud"
            }`}
          >
            <Table2 size={16} aria-hidden="true" />
            {dict.a11y.mapAsTable}
          </button>
        </div>
      </div>

      {view === "map" ? (
        <div className="flex flex-col items-center gap-3">
          <StadiumMap />
          <MapLegend />
        </div>
      ) : (
        <ZoneDataTable />
      )}

      <ZoneDetailCard />
    </section>
  );
}

/** Detail readout for the keyboard/pointer-selected zone. */
function ZoneDetailCard() {
  const { dict, locale } = useI18n();
  const selectedZoneId = useTelemetryStore((state) => state.selectedZoneId);
  const zone = useTelemetryStore((state) =>
    state.selectedZoneId === null
      ? undefined
      : state.snapshot?.zones.find((candidate) => candidate.id === state.selectedZoneId),
  );

  if (selectedZoneId === null || !zone) return null;

  return (
    <div
      data-testid="zone-detail"
      className="flex flex-wrap items-baseline gap-x-6 gap-y-1 rounded-lg border border-edge bg-surface px-4 py-3"
    >
      <span className="text-base font-bold">{zoneDisplayName(dict, zone.id)}</span>
      <span className="font-mono text-sm tabular-nums">
        {zone.pct}% · {zone.occupancy.toLocaleString(locale)} /{" "}
        {zone.capacity.toLocaleString(locale)}
      </span>
      <span className="text-sm text-cloud-muted">{trendLabel(dict, zone.trend)}</span>
    </div>
  );
}
