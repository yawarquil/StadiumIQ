import { z } from "zod";
import { GATE_IDS, isZoneId } from "@/lib/simulation/stadium";
import { type TelemetrySnapshot } from "@/lib/telemetry/snapshot";
import { err, ok, type Result } from "./provider";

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

function getZoneOccupancy(args: z.infer<typeof zoneArgs>, telemetry: TelemetrySnapshot) {
  if (!isZoneId(args.zoneId)) return err(`invalid-args` as const, `unknown zone ${args.zoneId}`);
  const zone = telemetry.zones.find((candidate) => candidate.id === args.zoneId);
  if (!zone) return err("invalid-args" as const, `zone ${args.zoneId} missing from snapshot`);
  return ok({
    zoneId: zone.id,
    pct: zone.pct,
    occupancy: zone.occupancy,
    capacity: zone.capacity,
    trend: zone.trend,
  });
}

function getQueueStats(args: z.infer<typeof queueArgs>, telemetry: TelemetrySnapshot) {
  if (args.gateId !== undefined && !(GATE_IDS as readonly string[]).includes(args.gateId)) {
    return err("invalid-args" as const, `unknown gate ${args.gateId}`);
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

function getTrend(args: z.infer<typeof zoneArgs>, telemetry: TelemetrySnapshot) {
  if (!isZoneId(args.zoneId)) return err("invalid-args" as const, `unknown zone ${args.zoneId}`);
  const zone = telemetry.zones.find((candidate) => candidate.id === args.zoneId);
  if (!zone) return err("invalid-args" as const, `zone ${args.zoneId} missing from snapshot`);
  return ok({ zoneId: zone.id, trend: zone.trend, pct: zone.pct });
}

interface ToolDef {
  readonly description: string;
  readonly schema: z.ZodType;
  readonly run: (args: never, telemetry: TelemetrySnapshot) => Result<unknown>;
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
} satisfies Record<string, ToolDef>;

export type AiToolName = keyof typeof TOOL_REGISTRY;

export const AI_TOOL_NAMES: readonly AiToolName[] = Object.keys(TOOL_REGISTRY) as AiToolName[];

/** Execute an allowlisted tool with zod-validated args. */
export function executeAiTool(
  name: string,
  args: unknown,
  telemetry: TelemetrySnapshot,
): Result<unknown> {
  if (!Object.hasOwn(TOOL_REGISTRY, name)) {
    return err("tool-not-allowed", `tool ${name} is not in the allowlist`);
  }
  const tool = TOOL_REGISTRY[name as AiToolName];
  const parsed = tool.schema.safeParse(args);
  if (!parsed.success) {
    return err("invalid-args", `invalid arguments for ${name}`);
  }
  return tool.run(parsed.data as never, telemetry);
}
