import { z } from "zod";

/**
 * Minimal SSE reader for fetch-POST streams (EventSource only supports GET).
 * Every frame is schema-validated before the UI sees it.
 */

const chatStreamEventSchema = z.object({
  type: z.enum(["chunk", "done", "error"]),
  text: z.string().optional(),
  code: z.string().optional(),
});

/** One decoded server-sent event from the concierge chat stream. */
export type ChatStreamEvent = z.infer<typeof chatStreamEventSchema>;

/** Parse "data: {...}\n\n" frames from a streaming response body. */
export async function* readChatStream(response: Response): AsyncGenerator<ChatStreamEvent> {
  const reader = response.body?.getReader();
  if (!reader) return;
  const decoder = new TextDecoder();
  let buffer = "";

  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });

      let separatorIndex = buffer.indexOf("\n\n");
      while (separatorIndex !== -1) {
        const frame = buffer.slice(0, separatorIndex);
        buffer = buffer.slice(separatorIndex + 2);
        const dataLine = frame.split("\n").find((line) => line.startsWith("data: "));
        if (dataLine) {
          try {
            const parsed = chatStreamEventSchema.safeParse(JSON.parse(dataLine.slice(6)));
            if (parsed.success) yield parsed.data;
          } catch {
            // Malformed frame — skip.
          }
        }
        separatorIndex = buffer.indexOf("\n\n");
      }
    }
  } finally {
    reader.releaseLock();
  }
}
