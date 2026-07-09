import { formatMessage, type Dictionary } from "@/lib/i18n";
import { type NodeLabel } from "@/lib/nav/graph";
import { type MitigationSuggestion } from "@/lib/ai/mitigation";
import { ZONES, isZoneId, type Direction } from "@/lib/simulation/stadium";

/**
 * Localized display names for physical places and structured AI suggestions.
 * All rendering goes through dictionary templates so every surface localizes
 * into the six supported locales.
 */

/** Localized compass-direction name (e.g. north → Norte). */
export function directionName(dict: Dictionary, direction: Direction): string {
  return dict.places[direction];
}

/** Human name for a zone id ("gate-c" → "Gate C" / "Puerta C" / "بوابة C"). */
export function zoneDisplayName(dict: Dictionary, zoneId: string): string {
  if (!isZoneId(zoneId)) return zoneId;
  const zone = ZONES[zoneId];
  if (zone.kind === "gate") {
    return formatMessage(dict.places.gate, { letter: zone.gateLetter ?? "" });
  }
  const direction = zone.direction ?? "north";
  const template = zone.kind === "concourse" ? dict.places.concourse : dict.places.bowl;
  return formatMessage(template, { direction: directionName(dict, direction) });
}

/** Localized trend word for arrows and screen readers. */
export function trendLabel(dict: Dictionary, trend: "up" | "down" | "flat"): string {
  if (trend === "up") return dict.common.trendUp;
  if (trend === "down") return dict.common.trendDown;
  return dict.common.trendFlat;
}

/** Render a structured mitigation suggestion in the active locale. */
export function mitigationText(dict: Dictionary, suggestion: MitigationSuggestion): string {
  switch (suggestion.kind) {
    case "open-gate-redirect":
      return formatMessage(dict.alerts.mitOpenGate, {
        gate: zoneDisplayName(dict, suggestion.overflowGateId),
        concourse: zoneDisplayName(dict, suggestion.viaConcourseId),
      });
    case "cross-route":
      return formatMessage(dict.alerts.mitCrossRoute, {
        concourse: zoneDisplayName(dict, suggestion.viaConcourseId),
      });
    case "stagger-egress":
      return formatMessage(dict.alerts.mitStagger, {
        zone: zoneDisplayName(dict, suggestion.zoneId),
      });
  }
}

/** The five node types whose name is a direction-filled dictionary template. */
type DirectionalLabel = Extract<NodeLabel, { readonly direction: Direction }>;

/** Shared renderer for direction-templated node names (this module ships in the client bundle, so it stays a lean switch). */
function directionalNodeName(dict: Dictionary, label: DirectionalLabel): string {
  const template =
    label.type === "concourse"
      ? dict.places.concourse
      : label.type === "bowlEntry"
        ? dict.places.bowl
        : label.type === "accessibleSeating"
          ? dict.places.accessibleSeating
          : label.type === "restroom"
            ? dict.places.restroom
            : dict.places.firstAid;
  return formatMessage(template, { direction: directionName(dict, label.direction) });
}

/** Human name for a nav-graph node label (fully localized). */
export function navNodeName(dict: Dictionary, label: NodeLabel): string {
  switch (label.type) {
    case "gate":
      return formatMessage(dict.places.gate, { letter: label.letter });
    case "section":
      return formatMessage(dict.places.section, { number: label.number });
    case "concession":
      return label.name;
    case "prayer":
      return dict.places.prayerRoom;
    case "services":
      return formatMessage(dict.places.services, { letter: label.letter });
    default:
      return directionalNodeName(dict, label);
  }
}
