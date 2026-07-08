"use client";

import { useShallow } from "zustand/react/shallow";
import { type GateId, GATE_LETTERS } from "@/lib/simulation/stadium";
import { gateCenter, gateLabelPoint, gatePath } from "@/lib/mapGeometry";
import { formatMessage } from "@/lib/i18n";
import { zoneDisplayName } from "@/lib/i18n/placeNames";
import { useDict } from "@/components/i18n/LocaleProvider";
import { selectZoneView, useTelemetryStore } from "@/components/telemetry/store";
import { bucketFor } from "@/lib/heatScale";

interface FanGateProps {
  readonly gateId: GateId;
  readonly selected: boolean;
  readonly onPick: (gateId: GateId) => void;
}

/**
 * A gate rendered as a keyboard-operable "you are here" origin picker: tapping
 * it sets the route start, so fans can point at the map instead of hunting the
 * dropdown. A small pip shows the gate's live crowd level (backed by the
 * legend, so it never conveys crowding by color alone).
 */
export function FanGate({ gateId, selected, onPick }: FanGateProps) {
  const dict = useDict();
  const view = useTelemetryStore(useShallow((state) => selectZoneView(state, gateId)));
  const center = gateCenter(gateId);
  const pip = gateLabelPoint(gateId);
  const label = formatMessage(dict.a11y.mapSetStart, {
    zone: zoneDisplayName(dict, gateId),
    pct: view?.pct ?? 0,
  });

  return (
    <g
      role="button"
      tabIndex={0}
      aria-label={label}
      aria-pressed={selected}
      className="fan-gate cursor-pointer outline-none"
      onClick={() => {
        onPick(gateId);
      }}
      onKeyDown={(event) => {
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          onPick(gateId);
        }
      }}
    >
      {selected && (
        <circle cx={center.x} cy={center.y} r={17} fill="var(--accent)" fillOpacity={0.18} />
      )}
      <path
        d={gatePath(gateId)}
        className="fan-gate-body"
        fill={selected ? "var(--accent)" : "var(--surface)"}
        stroke={selected ? "var(--accent)" : "var(--line)"}
        strokeWidth={selected ? 2 : 1.25}
        strokeLinejoin="round"
      />
      <text
        x={center.x}
        y={center.y}
        textAnchor="middle"
        dominantBaseline="central"
        fontSize={10}
        fontWeight={800}
        fill={selected ? "var(--accent-fg)" : "var(--fg)"}
        pointerEvents="none"
      >
        {GATE_LETTERS[gateId]}
      </text>
      {view && (
        <circle
          cx={pip.x}
          cy={pip.y}
          r={2.6}
          fill={bucketFor(view.pct).fill}
          stroke="var(--surface)"
          strokeWidth={0.8}
          pointerEvents="none"
        />
      )}
    </g>
  );
}
