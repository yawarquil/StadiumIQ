import { telemetrySnapshotSchema } from "@/lib/telemetry/snapshot";
import { useTelemetryStore, type ConnectionStatus } from "./store";

/**
 * The single app-wide telemetry connection.
 *
 * Strategy: SSE first with exponential-backoff reconnects (1s → 15s cap);
 * after three consecutive failures a 5s polling loop starts in parallel and
 * keeps data flowing until SSE recovers. Every payload — streamed or polled —
 * is zod-validated before it reaches the store.
 */

const POLL_INTERVAL_MS = 5_000;
const MAX_BACKOFF_MS = 15_000;
const FAILURES_BEFORE_POLLING = 3;

function ingestRaw(raw: unknown): void {
  const parsed = telemetrySnapshotSchema.safeParse(raw);
  if (parsed.success) {
    useTelemetryStore.getState().ingest(parsed.data);
  }
}

/** Open the connection; returns a dispose function. Call once per app. */
export function connectTelemetry(): () => void {
  let source: EventSource | null = null;
  let reconnectTimer: ReturnType<typeof setTimeout> | null = null;
  let pollTimer: ReturnType<typeof setInterval> | null = null;
  let failures = 0;
  let disposed = false;

  const setConnection = (status: ConnectionStatus): void => {
    useTelemetryStore.getState().setConnection(status);
  };

  const stopPolling = (): void => {
    if (pollTimer !== null) {
      clearInterval(pollTimer);
      pollTimer = null;
    }
  };

  const pollOnce = async (): Promise<void> => {
    try {
      const response = await fetch("/api/telemetry/snapshot", { cache: "no-store" });
      if (!response.ok) return;
      ingestRaw(await response.json());
    } catch {
      // Network hiccup — the next poll or SSE reconnect will recover.
    }
  };

  const startPolling = (): void => {
    if (pollTimer !== null) return;
    setConnection("polling");
    void pollOnce();
    pollTimer = setInterval(() => {
      void pollOnce();
    }, POLL_INTERVAL_MS);
  };

  const open = (): void => {
    if (disposed) return;
    source = new EventSource("/api/telemetry/stream");

    source.onopen = () => {
      failures = 0;
      stopPolling();
      setConnection("live");
    };

    source.onmessage = (event: MessageEvent<string>) => {
      try {
        ingestRaw(JSON.parse(event.data));
      } catch {
        // Malformed frame — ignore; the next tick supersedes it.
      }
    };

    source.onerror = () => {
      source?.close();
      source = null;
      if (disposed) return;
      failures += 1;
      if (failures >= FAILURES_BEFORE_POLLING) {
        startPolling();
      } else {
        setConnection("connecting");
      }
      const backoff = Math.min(MAX_BACKOFF_MS, 1_000 * 2 ** (failures - 1));
      reconnectTimer = setTimeout(open, backoff);
    };
  };

  setConnection("connecting");
  open();

  return () => {
    disposed = true;
    source?.close();
    if (reconnectTimer !== null) clearTimeout(reconnectTimer);
    stopPolling();
  };
}
