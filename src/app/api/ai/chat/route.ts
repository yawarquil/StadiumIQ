import { NextResponse } from "next/server";
import { z } from "zod";
import { getProvider } from "@/lib/ai";
import { getSharedAiCache, makeCacheKey } from "@/lib/ai/cache";
import { detectInjection, isPromptProbe, sanitizeUserText } from "@/lib/ai/guards";
import { MOCK_TEMPLATES } from "@/lib/ai/mockTemplates";
import { buildConciergeSystemPrompt } from "@/lib/ai/prompts";
import { guardedStream } from "@/lib/ai/streaming";
import { type ChatContext } from "@/lib/ai/provider";
import { env } from "@/lib/env";
import { LOCALES } from "@/lib/i18n/types";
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

const SESSION_COOKIE = "siq_sid";

/** Rate-limit identity: anonymous session cookie, falling back to IP. */
function clientKey(request: Request): { key: string; newSessionId: string | null } {
  const cookies = request.headers.get("cookie") ?? "";
  const match = /(?:^|;\s*)siq_sid=([\w-]+)/.exec(cookies);
  if (match?.[1]) return { key: `sid:${match[1]}`, newSessionId: null };
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) {
    const ip = forwarded.split(",")[0]?.trim();
    if (ip) return { key: `ip:${ip}`, newSessionId: crypto.randomUUID() };
  }
  return { key: "anon", newSessionId: crypto.randomUUID() };
}

function sessionCookieHeader(sessionId: string): string {
  const secure = env.isProduction ? "; Secure" : "";
  return `${SESSION_COOKIE}=${sessionId}; Path=/; HttpOnly; SameSite=Lax${secure}`;
}

/** Split cached text into chunks so replays stream like live answers. */
function chunksOf(text: string): string[] {
  const words = text.split(/(?<=\s)/);
  const chunks: string[] = [];
  for (let i = 0; i < words.length; i += 6) {
    chunks.push(words.slice(i, i + 6).join(""));
  }
  return chunks;
}

/**
 * Streaming concierge chat.
 * Pipeline: rate limit → zod body validation → sanitize → injection guards
 * (refusals never reach a provider) → cache → provider stream under
 * timeout/retry guard → cache fill.
 */
export async function POST(request: Request): Promise<Response> {
  const { key, newSessionId } = clientKey(request);
  const rate = getAiRateLimiter().check(key);
  if (!rate.allowed) {
    return NextResponse.json(
      { error: "rate-limited", retryAfterSeconds: rate.retryAfterSeconds },
      { status: 429, headers: { "Retry-After": String(rate.retryAfterSeconds) } },
    );
  }

  let rawBody: unknown;
  try {
    rawBody = await request.json();
  } catch {
    return NextResponse.json({ error: "invalid-json" }, { status: 400 });
  }
  const parsed = chatBodySchema.safeParse(rawBody);
  if (!parsed.success) {
    return NextResponse.json({ error: "invalid-body" }, { status: 400 });
  }

  const locale = parsed.data.locale;
  const sanitized = sanitizeUserText(parsed.data.message);
  if (sanitized.length === 0) {
    return NextResponse.json({ error: "empty-message" }, { status: 400 });
  }

  const telemetry = getTelemetryHub().current();
  const cache = getSharedAiCache();
  const cacheKey = makeCacheKey(sanitized, locale, telemetry.dataVersion);

  const encoder = new TextEncoder();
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
      const send = (event: Record<string, unknown>): void => {
        try {
          controller.enqueue(encoder.encode(`data: ${JSON.stringify(event)}\n\n`));
        } catch {
          // Client disconnected mid-stream.
        }
      };
      const finish = (): void => {
        try {
          controller.close();
        } catch {
          // Already closed.
        }
      };

      // Guard refusals are served without touching any provider.
      if (detectInjection(sanitized).flagged) {
        send({ type: "chunk", text: MOCK_TEMPLATES[locale].refusal });
        send({ type: "done" });
        finish();
        return;
      }
      if (isPromptProbe(sanitized)) {
        send({ type: "chunk", text: MOCK_TEMPLATES[locale].promptProbe });
        send({ type: "done" });
        finish();
        return;
      }

      const cached = cache.get(cacheKey);
      if (!env.isProduction) {
        console.warn(`[ai-cache] ${cached === undefined ? "miss" : "hit"} ${cacheKey}`);
      }
      if (cached !== undefined) {
        for (const chunk of chunksOf(cached)) {
          send({ type: "chunk", text: chunk });
        }
        send({ type: "done" });
        finish();
        return;
      }

      const provider = getProvider();
      const context: ChatContext = {
        locale,
        userText: sanitized,
        history: parsed.data.history,
        telemetry,
        systemPrompt: buildConciergeSystemPrompt(locale),
        signal: request.signal,
      };

      let fullText = "";
      let errored = false;
      for await (const event of guardedStream(() => provider.stream(context), {
        timeoutMs: 15_000,
        maxAttempts: 2,
        retryDelayMs: 750,
        signal: request.signal,
      })) {
        if (event.type === "chunk") {
          fullText += event.text;
          send(event);
        } else {
          errored = true;
          send(event);
        }
      }

      if (!errored && fullText.length > 0) {
        cache.set(cacheKey, fullText);
        send({ type: "done" });
      }
      finish();
    },
  });

  return new Response(stream, { headers });
}
