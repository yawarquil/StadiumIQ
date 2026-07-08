import { type IncidentRecord, type TriageResult } from "@/lib/ai/triage";

/**
 * In-memory incident log (server process singleton, like the telemetry hub).
 * Session-scoped by design: the demo persists nothing across restarts and
 * stores no PII (SECURITY.md). Capped so memory stays bounded.
 */

export interface StoredIncident extends IncidentRecord {
  readonly triage: TriageResult;
}

const MAX_INCIDENTS = 100;

interface IncidentsGlobal {
  __stadiumiqIncidents?: { list: StoredIncident[]; nextId: number };
}

function getState(): { list: StoredIncident[]; nextId: number } {
  const store = globalThis as IncidentsGlobal;
  store.__stadiumiqIncidents ??= { list: [], nextId: 101 };
  return store.__stadiumiqIncidents;
}

/** Sequential, human-readable incident ids: INC-101, INC-102… */
export function nextIncidentId(): string {
  const state = getState();
  const id = `INC-${state.nextId}`;
  state.nextId += 1;
  return id;
}

export function addIncident(incident: StoredIncident): void {
  const state = getState();
  state.list.unshift(incident);
  if (state.list.length > MAX_INCIDENTS) state.list.length = MAX_INCIDENTS;
}

/** Newest first. */
export function listIncidents(): readonly StoredIncident[] {
  return getState().list;
}

/** Test hook: reset the singleton. */
export function resetIncidentsForTest(): void {
  (globalThis as IncidentsGlobal).__stadiumiqIncidents = undefined;
}
