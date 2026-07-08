"use client";

import { useMemo, useState } from "react";
import { Accessibility } from "lucide-react";
import { findRoute, type RouteOptions, type RouteResult } from "@/lib/nav/astar";
import { nearestPoi } from "@/lib/nav/directions";
import { type NodeKind } from "@/lib/nav/graph";
import { GATE_IDS, SEAT_SECTIONS, isZoneId, type ZoneId } from "@/lib/simulation/stadium";
import { formatMessage } from "@/lib/i18n";
import { zoneDisplayName } from "@/lib/i18n/placeNames";
import { useI18n } from "@/components/i18n/LocaleProvider";
import { useTelemetryStore } from "@/components/telemetry/store";
import { FanMap } from "./FanMap";
import { RouteDirections } from "./RouteDirections";

/**
 * Congestion-aware wayfinding. Routing runs client-side over the pure nav
 * graph, weighted by the LIVE occupancy snapshot from the shared stream —
 * a crowded concourse genuinely changes the suggested path. The accessible
 * toggle removes stairs edges entirely (elevators keep everything reachable).
 */
export function NavigatePlanner() {
  const { dict } = useI18n();
  const snapshot = useTelemetryStore((state) => state.snapshot);
  const [fromId, setFromId] = useState("gate-c");
  const [accessible, setAccessible] = useState(false);
  const [target, setTarget] = useState<
    | { readonly kind: "poi"; readonly poiKind: NodeKind }
    | { readonly kind: "section"; readonly sectionId: string }
    | null
  >(null);

  const congestion = useMemo(() => {
    const map: Partial<Record<ZoneId, number>> = {};
    for (const zone of snapshot?.zones ?? []) {
      if (isZoneId(zone.id)) map[zone.id] = zone.pct / 100;
    }
    return map;
  }, [snapshot?.zones]);

  const options: RouteOptions = useMemo(
    () => ({ accessible, congestion }),
    [accessible, congestion],
  );

  const route: RouteResult | null = useMemo(() => {
    if (!target) return null;
    if (target.kind === "section") {
      return findRoute(fromId, `section-${target.sectionId}`, options);
    }
    return nearestPoi(fromId, target.poiKind, options)?.route ?? null;
  }, [fromId, target, options]);

  const routeUsesCongestedZone = useMemo(
    () => (route ? route.edges.some((edge) => (congestion[edge.zone] ?? 0) > 0.55) : false),
    [route, congestion],
  );

  const poiButtons: readonly { readonly poiKind: NodeKind; readonly label: string }[] = [
    { poiKind: "restroom", label: dict.navigate.nearestRestroom },
    { poiKind: "concession", label: dict.navigate.nearestConcession },
    { poiKind: "first-aid", label: dict.navigate.nearestFirstAid },
    { poiKind: "prayer", label: dict.navigate.nearestPrayer },
  ];

  return (
    <div className="mx-auto grid w-full max-w-5xl gap-10 lg:grid-cols-[minmax(0,24rem)_minmax(0,1fr)]">
      <div className="flex flex-col gap-5">
        <header className="flex flex-col gap-1">
          <h1 className="text-3xl font-black tracking-tight text-ink">{dict.navigate.title}</h1>
          <p className="text-base text-zinc-700">{dict.navigate.subtitle}</p>
        </header>

        <div className="flex flex-col gap-1.5">
          <label htmlFor="nav-from" className="text-sm font-semibold text-ink">
            {dict.navigate.yourZone}
          </label>
          <select
            id="nav-from"
            value={fromId}
            onChange={(event) => {
              setFromId(event.target.value);
            }}
            className="min-h-11 rounded-lg border border-zinc-300 bg-white px-3 text-sm text-ink"
          >
            <optgroup label={dict.ops.zoneColumn}>
              {GATE_IDS.map((gateId) => (
                <option key={gateId} value={gateId}>
                  {zoneDisplayName(dict, gateId)}
                </option>
              ))}
            </optgroup>
            <optgroup label={dict.navigate.seatSection}>
              {SEAT_SECTIONS.map((section) => (
                <option key={section.id} value={`section-${section.id}`}>
                  {formatMessage(dict.places.section, { number: section.id })}
                </option>
              ))}
            </optgroup>
          </select>
        </div>

        <div className="flex items-start gap-3">
          <button
            type="button"
            role="switch"
            aria-checked={accessible}
            onClick={() => {
              setAccessible((current) => !current);
            }}
            className={`relative mt-0.5 h-6 w-11 shrink-0 rounded-full transition-colors ${
              accessible ? "bg-pitch" : "bg-zinc-300"
            }`}
          >
            <span className="sr-only">{dict.navigate.accessibleToggle}</span>
            <span
              aria-hidden="true"
              className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-all ${
                accessible ? "start-[1.375rem]" : "start-0.5"
              }`}
            />
          </button>
          <div>
            <p className="flex items-center gap-1.5 text-sm font-semibold text-ink">
              <Accessibility size={15} aria-hidden="true" className="text-pitch" />
              {dict.navigate.accessibleToggle}
            </p>
            <p className="text-xs text-zinc-600">{dict.navigate.accessibleHint}</p>
          </div>
        </div>

        <fieldset className="flex flex-col gap-2">
          <legend className="mb-1 text-sm font-semibold text-ink">
            {dict.navigate.destination}
          </legend>
          <div className="flex flex-wrap gap-2">
            {poiButtons.map((poi) => (
              <button
                key={poi.poiKind}
                type="button"
                aria-pressed={target?.kind === "poi" && target.poiKind === poi.poiKind}
                onClick={() => {
                  setTarget({ kind: "poi", poiKind: poi.poiKind });
                }}
                className={`min-h-11 rounded-full border px-4 text-sm font-medium transition-colors ${
                  target?.kind === "poi" && target.poiKind === poi.poiKind
                    ? "border-pitch bg-pitch/10 text-pitch"
                    : "border-zinc-300 bg-white text-zinc-700 hover:border-pitch hover:text-pitch"
                }`}
              >
                {poi.label}
              </button>
            ))}
          </div>
          <div className="mt-1 flex items-end gap-2">
            <div className="flex flex-1 flex-col gap-1.5">
              <label htmlFor="nav-seat" className="text-sm font-medium text-ink">
                {dict.navigate.findMySeat}
              </label>
              <select
                id="nav-seat"
                value={target?.kind === "section" ? target.sectionId : ""}
                onChange={(event) => {
                  if (event.target.value !== "") {
                    setTarget({ kind: "section", sectionId: event.target.value });
                  }
                }}
                className="min-h-11 rounded-lg border border-zinc-300 bg-white px-3 text-sm text-ink"
              >
                <option value="">{dict.navigate.seatSection}</option>
                {SEAT_SECTIONS.map((section) => (
                  <option key={section.id} value={section.id}>
                    {formatMessage(dict.places.section, { number: section.id })}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </fieldset>

        {target && !route && (
          <p role="status" className="text-sm font-medium text-red-700">
            {dict.navigate.noRoute}
          </p>
        )}

        {route && <RouteDirections route={route} congested={routeUsesCongestedZone} />}
      </div>

      <div className="flex items-start justify-center">
        <FanMap route={route} />
      </div>
    </div>
  );
}
