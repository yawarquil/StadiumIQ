import { GoogleGenAI } from "@google/genai";
import { env } from "@/lib/env";
import { wrapUserText } from "./prompts";
import {
  err,
  ok,
  type ChatContext,
  type LLMProvider,
  type Result,
  type StructuredContext,
} from "./provider";

/**
 * Gemini implementation of the LLM contract.
 *
 * ONLY imported by server route handlers (via getProvider in ./index.ts);
 * the API key never reaches the client bundle — verified by the
 * build-output secret grep in CI (see SECURITY.md). Excluded from unit
 * coverage because it requires a live key; all functional tests run against
 * the MockProvider, which shares this exact interface.
 */

/** Latest flash-class model; one constant so upgrades are a one-line diff. */
const GEMINI_MODEL = "gemini-2.5-flash-lite";

let client: GoogleGenAI | null = null;

function getClient(): GoogleGenAI | null {
  if (env.geminiApiKey === null) return null;
  client ??= new GoogleGenAI({ apiKey: env.geminiApiKey });
  return client;
}

function toContents(context: ChatContext) {
  return [
    ...context.history.map((message) => ({
      role: message.role === "assistant" ? ("model" as const) : ("user" as const),
      parts: [{ text: message.content }],
    })),
    { role: "user" as const, parts: [{ text: wrapUserText(context.userText) }] },
  ];
}

/** Server-only Gemini implementation of LLMProvider (used when a key is set). */
export const geminiProvider: LLMProvider = {
  name: "gemini",

  async chat(context: ChatContext): Promise<Result<string>> {
    const genai = getClient();
    if (!genai) return err("provider", "GEMINI_API_KEY is not configured");
    try {
      const response = await genai.models.generateContent({
        model: GEMINI_MODEL,
        contents: toContents(context),
        config: {
          systemInstruction: context.systemPrompt ?? "",
          abortSignal: context.signal,
        },
      });
      const text = response.text;
      if (text === undefined || text.length === 0) return err("provider", "empty response");
      return ok(text);
    } catch (cause) {
      if (context.signal?.aborted) return err("aborted", "request aborted");
      return err("provider", cause instanceof Error ? cause.message : "gemini request failed");
    }
  },

  async generateStructured(context: StructuredContext): Promise<Result<unknown>> {
    const genai = getClient();
    if (!genai) return err("provider", "GEMINI_API_KEY is not configured");
    try {
      const response = await genai.models.generateContent({
        model: GEMINI_MODEL,
        contents: [{ role: "user", parts: [{ text: wrapUserText(context.input) }] }],
        config: {
          systemInstruction: `You perform the task "${context.taskKind}" and reply with a single JSON object only — no prose, no markdown fences.`,
          responseMimeType: "application/json",
          abortSignal: context.signal,
        },
      });
      const text = response.text;
      if (text === undefined) return err("provider", "empty response");
      try {
        return ok(JSON.parse(text));
      } catch {
        return err("parse", "gemini returned non-JSON output");
      }
    } catch (cause) {
      if (context.signal?.aborted) return err("aborted", "request aborted");
      return err("provider", cause instanceof Error ? cause.message : "gemini request failed");
    }
  },

  async *stream(context: ChatContext): AsyncGenerator<string> {
    const genai = getClient();
    if (!genai) throw new Error("GEMINI_API_KEY is not configured");
    const response = await genai.models.generateContentStream({
      model: GEMINI_MODEL,
      contents: toContents(context),
      config: {
        systemInstruction: context.systemPrompt ?? "",
        abortSignal: context.signal,
      },
    });
    for await (const chunk of response) {
      const text = chunk.text;
      if (text !== undefined && text.length > 0) yield text;
    }
  },
};
