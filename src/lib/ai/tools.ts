import { z } from "zod";
import { GATE_IDS, isZoneId } from "@/lib/simulation/stadium";
import { type TelemetrySnapshot, type TelemetryZone } from "@/lib/telemetry/types";
import { type StoredIncident } from "@/lib/incidents/store";
import { err, ok, type Result } from "./provider";

/** Everything a tool may read. Injected by the route — never ambient. */
export interface AiToolContext {
  readonly telemetry: TelemetrySnapshot;
  readonly incidents?: readonly StoredIncident[];
}

/**
 * The AI function-calling layer.
 *
 * THE ALLOWLIST IS ENFORCED IN CODE: `executeAiTool` only dispatches names
 * present in this registry — a model (or a prompt-injected user) asking for
 * any other tool gets a typed `tool-not-allowed` error, regardless of what
 * any prompt says. Arguments are zod-validated (strict objects, unknown keys
 * rejected). Tools are pure reads over the telemetry snapshot.
 */

const zoneArgs = z.strictObject({ zoneId: z.string() });
const queueArgs = z.strictObject({ gateId: z.string().optional() });
const incidentsArgs = z.strictObject({ limit: z.number().int().min(1).max(20).optional() });

/** Resolve a zone id to its snapshot row — the shared front door for zone tools. */
function findZone(zoneId: string, telemetry: TelemetrySnapshot): Result<TelemetryZone> {
  if (!isZoneId(zoneId)) return err("invalid-args", `unknown zone ${zoneId}`);
  const zone = telemetry.zones.find((candidate) => candidate.id === zoneId);
  if (!zone) return err("invalid-args", `zone ${zoneId} missing from snapshot`);
  return ok(zone);
}

function getZoneOccupancy(args: z.infer<typeof zoneArgs>, context: AiToolContext) {
  const zone = findZone(args.zoneId, context.telemetry);
  if (!zone.ok) return zone;
  return ok({
    zoneId: zone.value.id,
    pct: zone.value.pct,
    occupancy: zone.value.occupancy,
    capacity: zone.value.capacity,
    trend: zone.value.trend,
  });
}

function getQueueStats(args: z.infer<typeof queueArgs>, context: AiToolContext) {
  const telemetry = context.telemetry;
  if (args.gateId !== undefined && !(GATE_IDS as readonly string[]).includes(args.gateId)) {
    return err("invalid-args", `unknown gate ${args.gateId}`);
  }
  const gates = telemetry.gates
    .filter((gate) => args.gateId === undefined || gate.id === args.gateId)
    .map((gate) => ({
      gateId: gate.id,
      queueLength: gate.queueLength,
      throughputPerMin: gate.throughputPerMin,
      predictedWaitMinutes: gate.predictedWaitMinutes,
      status: gate.status,
    }));
  return ok(gates);
}

function getTrend(args: z.infer<typeof zoneArgs>, context: AiToolContext) {
  const zone = findZone(args.zoneId, context.telemetry);
  if (!zone.ok) return zone;
  return ok({ zoneId: zone.value.id, trend: zone.value.trend, pct: zone.value.pct });
}

function getIncidents(args: z.infer<typeof incidentsArgs>, context: AiToolContext) {
  const limit = args.limit ?? 10;
  const incidents = (context.incidents ?? []).slice(0, limit).map((incident) => ({
    id: incident.id,
    severity: incident.triage.severity,
    category: incident.triage.category,
    zoneId: incident.zoneId,
    summary: incident.triage.summary,
    status: incident.status,
    createdMinute: incident.createdMinute,
  }));
  return ok(incidents);
}

interface ToolDef {
  readonly description: string;
  readonly schema: z.ZodType;
  readonly run: (args: never, context: AiToolContext) => Result<unknown>;
}

const TOOL_REGISTRY = {
  getZoneOccupancy: {
    description: "Current occupancy for one zone (gates, concourses, bowl quadrants).",
    schema: zoneArgs,
    run: getZoneOccupancy,
  },
  getQueueStats: {
    description: "Queue length, throughput, predicted wait and status per gate.",
    schema: queueArgs,
    run: getQueueStats,
  },
  getTrend: {
    description: "Occupancy trend (up/down/flat) for one zone.",
    schema: zoneArgs,
    run: getTrend,
  },
  getIncidents: {
    description: "Latest triaged incidents from the operations log.",
    schema: incidentsArgs,
    run: getIncidents,
  },
} satisfies Record<string, ToolDef>;

/** Name of one of the four code-allowlisted copilot tools. */
export type AiToolName = keyof typeof TOOL_REGISTRY;

/** The exact set of tools the copilot may call — enforced in code, not prompt. */
export const AI_TOOL_NAMES: readonly AiToolName[] = Object.keys(TOOL_REGISTRY) as AiToolName[];

/** Execute an allowlisted tool with zod-validated args. */
export function executeAiTool(
  name: string,
  args: unknown,
  context: AiToolContext,
): Result<unknown> {
  if (!Object.hasOwn(TOOL_REGISTRY, name)) {
    return err("tool-not-allowed", `tool ${name} is not in the allowlist`);
  }
  const tool = TOOL_REGISTRY[name as AiToolName];
  const parsed = tool.schema.safeParse(args);
  if (!parsed.success) {
    return err("invalid-args", `invalid arguments for ${name}`);
  }
  return tool.run(parsed.data as never, context);
}
