import { z } from "zod";
import { getProvider } from "@/lib/ai";
import { getSharedAiCache, makeCacheKey } from "@/lib/ai/cache";
import { chunkWords } from "@/lib/ai/chunkText";
import { detectInjection, isPromptProbe, sanitizeUserText } from "@/lib/ai/guards";
import { getClientIdentity, sessionCookieHeader } from "@/lib/ai/http";
import { MOCK_TEMPLATES } from "@/lib/ai/mockTemplates";
import { buildConciergeSystemPrompt } from "@/lib/ai/prompts";
import { type ChatContext } from "@/lib/ai/provider";
import { guardedStream } from "@/lib/ai/streaming";
import { jsonError, rateLimited, readJsonBody } from "@/lib/api/request";
import { env } from "@/lib/env";
import { LOCALES, type Locale } from "@/lib/i18n/types";
import { getAiRateLimiter } from "@/lib/rateLimit";
import { getTelemetryHub } from "@/lib/telemetry/host";

export const dynamic = "force-dynamic";

/** Strict body contract: unknown keys are rejected. */
const chatBodySchema = z.strictObject({
  message: z.string().min(1).max(2000),
  locale: z.enum(LOCALES),
  history: z
    .array(
      z.strictObject({
        role: z.enum(["user", "assistant"]),
        content: z.string().max(4000),
      }),
    )
    .max(12)
    .default([]),
});

/** Minimal SSE sink: JSON events out, close once, swallow client disconnects. */
interface SseWriter {
  readonly send: (event: Record<string, unknown>) => void;
  readonly finish: () => void;
}

function createSseWriter(controller: ReadableStreamDefaultController<Uint8Array>): SseWriter {
  const encoder = new TextEncoder();
  return {
    send(event) {
      try {
        controller.enqueue(encoder.encode(`data: ${JSON.stringify(event)}\n\n`));
      } catch {
        // Client disconnected mid-stream.
      }
    },
    finish() {
      try {
        controller.close();
      } catch {
        // Already closed.
      }
    },
  };
}

/** Emit pre-computed chunks (guard refusals, cache replays) and close. */
function replayAndClose(writer: SseWriter, chunks: Iterable<string>): void {
  for (const text of chunks) {
    writer.send({ type: "chunk", text });
  }
  writer.send({ type: "done" });
  writer.finish();
}

/** Injection/probe refusal for this text, served without touching any provider. */
function guardRefusalFor(text: string, locale: Locale): string | null {
  if (detectInjection(text).flagged) return MOCK_TEMPLATES[locale].refusal;
  if (isPromptProbe(text)) return MOCK_TEMPLATES[locale].promptProbe;
  return null;
}

/**
 * Stream the provider's answer under the timeout/retry guard, filling the
 * cache only on clean completion so failed streams are never replayed.
 */
async function streamProviderAnswer(
  writer: SseWriter,
  context: ChatContext,
  cacheKey: string,
): Promise<void> {
  let fullText = "";
  let errored = false;
  for await (const event of guardedStream(() => getProvider().stream(context), {
    timeoutMs: 15_000,
    maxAttempts: 2,
    retryDelayMs: 750,
    signal: context.signal,
  })) {
    if (event.type === "chunk") {
      fullText += event.text;
    } else {
      errored = true;
    }
    writer.send(event);
  }

  if (!errored && fullText.length > 0) {
    getSharedAiCache().set(cacheKey, fullText);
    writer.send({ type: "done" });
  }
  writer.finish();
}

/**
 * Streaming concierge chat.
 * Pipeline: rate limit → zod body validation → sanitize → injection guards
 * (refusals never reach a provider) → cache → provider stream under
 * timeout/retry guard → cache fill.
 */
export async function POST(request: Request): Promise<Response> {
  const { key, newSessionId } = getClientIdentity(request);
  const rate = getAiRateLimiter().check(key);
  if (!rate.allowed) return rateLimited(rate.retryAfterSeconds);

  const body = await readJsonBody(request, chatBodySchema);
  if (!body.ok) return body.error;

  const locale = body.data.locale;
  const sanitized = sanitizeUserText(body.data.message);
  if (sanitized.length === 0) {
    return jsonError("empty-message", 400);
  }

  const telemetry = getTelemetryHub().current();
  const cache = getSharedAiCache();
  const cacheKey = makeCacheKey(sanitized, locale, telemetry.dataVersion);

  const headers = new Headers({
    "Content-Type": "text/event-stream",
    "Cache-Control": "no-cache, no-transform",
    Connection: "keep-alive",
  });
  if (newSessionId !== null) {
    headers.set("Set-Cookie", sessionCookieHeader(newSessionId));
  }

  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      const writer = createSseWriter(controller);

      // Guard refusals are served without touching any provider.
      const refusal = guardRefusalFor(sanitized, locale);
      if (refusal !== null) {
        replayAndClose(writer, [refusal]);
        return;
      }

      const cached = cache.get(cacheKey);
      if (!env.isProduction) {
        console.warn(`[ai-cache] ${cached === undefined ? "miss" : "hit"} ${cacheKey}`);
      }
      if (cached !== undefined) {
        replayAndClose(writer, chunkWords(cached, 6));
        return;
      }

      const context: ChatContext = {
        locale,
        userText: sanitized,
        history: body.data.history,
        telemetry,
        systemPrompt: buildConciergeSystemPrompt(locale),
        signal: request.signal,
      };
      await streamProviderAnswer(writer, context, cacheKey);
    },
  });

  return new Response(stream, { headers });
}
