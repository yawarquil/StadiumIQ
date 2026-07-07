"use client";

import { useI18n } from "@/features/i18n/LocaleProvider";
import { trendLabel, zoneDisplayName } from "@/features/i18n/placeNames";
import { useTelemetryStore } from "@/features/telemetry/store";

/** Accessible tabular alternative to the heatmap — same data, same order. */
export function ZoneDataTable() {
  const { dict, locale } = useI18n();
  const zones = useTelemetryStore((state) => state.snapshot?.zones);

  if (!zones) {
    return <p className="text-sm text-cloud-muted">{dict.common.loading}</p>;
  }

  return (
    <div tabIndex={0} role="region" aria-label={dict.ops.mapHeading} className="overflow-x-auto">
      <table className="w-full min-w-[28rem] border-collapse text-sm">
        <caption className="sr-only">{dict.a11y.stadiumMap}</caption>
        <thead>
          <tr className="border-b border-edge text-left text-xs uppercase tracking-wider text-cloud-muted">
            <th scope="col" className="py-2 pe-3 font-semibold">
              {dict.ops.zoneColumn}
            </th>
            <th scope="col" className="px-3 py-2 font-semibold">
              {dict.common.occupancy}
            </th>
            <th scope="col" className="px-3 py-2 font-semibold">
              {dict.common.capacity}
            </th>
            <th scope="col" className="px-3 py-2 font-semibold">
              {dict.ops.occupancyColumn}
            </th>
            <th scope="col" className="ps-3 py-2 font-semibold">
              {dict.ops.trendColumn}
            </th>
          </tr>
        </thead>
        <tbody>
          {zones.map((zone) => (
            <tr key={zone.id} className="border-b border-edge/60">
              <th scope="row" className="py-2 pe-3 text-start font-medium text-cloud">
                {zoneDisplayName(dict, zone.id)}
              </th>
              <td className="px-3 py-2 font-mono tabular-nums">
                {zone.occupancy.toLocaleString(locale)}
              </td>
              <td className="px-3 py-2 font-mono tabular-nums">
                {zone.capacity.toLocaleString(locale)}
              </td>
              <td className="px-3 py-2 font-mono tabular-nums">{zone.pct}%</td>
              <td className="ps-3 py-2">{trendLabel(dict, zone.trend)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
