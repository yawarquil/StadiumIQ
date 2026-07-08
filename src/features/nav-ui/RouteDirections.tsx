"use client";

import { CornerDownRight, Footprints } from "lucide-react";
import { type RouteResult } from "@/lib/nav/astar";
import { buildSteps } from "@/lib/nav/directions";
import { nodeById } from "@/lib/nav/graph";
import { formatMessage } from "@/lib/i18n";
import { navNodeName } from "@/lib/i18n/placeNames";
import { useI18n } from "@/components/i18n/LocaleProvider";

/** Localized step-by-step directions for a computed route. */
export function RouteDirections({
  route,
  congested,
}: {
  readonly route: RouteResult;
  readonly congested: boolean;
}) {
  const { dict } = useI18n();
  return (
    <section aria-labelledby="directions-heading" className="flex flex-col gap-2">
      <h2 id="directions-heading" className="text-lg font-bold text-fg">
        {dict.navigate.directionsHeading}
      </h2>
      <p className="font-mono text-sm font-semibold text-pitch">
        {formatMessage(dict.navigate.routeSummary, {
          distance: route.distanceM,
          eta: route.etaMinutes,
        })}
      </p>
      {congested && <p className="text-xs font-medium text-warn">{dict.navigate.congestionNote}</p>}
      <ol className="flex flex-col gap-1.5">
        {buildSteps(route).map((step, index) => {
          const node = nodeById(step.nodeId);
          const place = node ? navNodeName(dict, node.label) : step.nodeId;
          const template = {
            start: dict.navigate.stepStart,
            walk: dict.navigate.stepWalk,
            stairs: dict.navigate.stepStairs,
            elevator: dict.navigate.stepElevator,
            ramp: dict.navigate.stepRamp,
            arrive: dict.navigate.stepArrive,
          }[step.kind];
          return (
            <li
              key={`${step.kind}-${step.nodeId}-${String(index)}`}
              className="flex items-start gap-2 text-sm text-fg"
            >
              {step.kind === "arrive" ? (
                <CornerDownRight
                  size={15}
                  aria-hidden="true"
                  className="mt-0.5 shrink-0 text-pitch rtl:-scale-x-100"
                />
              ) : (
                <Footprints
                  size={15}
                  aria-hidden="true"
                  className="mt-0.5 shrink-0 text-fg-subtle"
                />
              )}
              {formatMessage(template, { place, distance: step.distanceM })}
            </li>
          );
        })}
      </ol>
    </section>
  );
}
