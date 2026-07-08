import { listAnnouncements } from "@/lib/announcements/store";
import { getTelemetryHub } from "@/lib/telemetry/host";
import { type TelemetrySnapshot } from "@/lib/telemetry/snapshot";

export const dynamic = "force-dynamic";

const HEARTBEAT_MS = 15_000;

/**
 * Server-Sent Events telemetry stream.
 *
 * Emits the current snapshot immediately on connect, then one event per
 * simulation tick, plus a comment heartbeat every 15s so proxies keep the
 * connection alive. Cleans up subscriber + timers when the client aborts.
 */
export function GET(request: Request): Response {
  const hub = getTelemetryHub();
  const encoder = new TextEncoder();

  const stream = new ReadableStream<Uint8Array>({
    start(controller) {
      let closed = false;

      const write = (chunk: string): void => {
        if (closed) return;
        try {
          controller.enqueue(encoder.encode(chunk));
        } catch {
          closed = true;
        }
      };

      const send = (snapshot: TelemetrySnapshot): void => {
        // PA broadcasts ride along in the shared stream — one connection.
        const payload = { ...snapshot, announcements: listAnnouncements() };
        write(`data: ${JSON.stringify(payload)}\n\n`);
      };

      write("retry: 4000\n\n");
      send(hub.current());
      const unsubscribe = hub.subscribe(send);
      const heartbeat = setInterval(() => {
        write(": heartbeat\n\n");
      }, HEARTBEAT_MS);

      const close = (): void => {
        if (closed) return;
        closed = true;
        clearInterval(heartbeat);
        unsubscribe();
        try {
          controller.close();
        } catch {
          // Already closed by the runtime.
        }
      };

      request.signal.addEventListener("abort", close);
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
    },
  });
}
