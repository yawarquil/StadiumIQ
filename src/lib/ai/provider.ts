import { type Locale } from "@/lib/i18n/types";
import { type TelemetrySnapshot } from "@/lib/telemetry/snapshot";

/**
 * The single LLM contract every AI feature talks to.
 *
 * Two implementations exist: GeminiProvider (server route handlers only) and
 * MockProvider (deterministic, network-free — the zero-config default and
 * the target of every automated test). Both stream, chat and produce
 * structured output through this interface, so features never know which
 * brain is behind them.
 */

export type AiErrorCode =
  | "timeout"
  | "provider"
  | "parse"
  | "aborted"
  | "rate-limited"
  | "unsupported"
  | "tool-not-allowed"
  | "invalid-args";

export interface AiError {
  readonly code: AiErrorCode;
  readonly message: string;
}

/** Uniform result type used across the AI layer (no thrown control flow). */
export type Result<T> =
  { readonly ok: true; readonly value: T } | { readonly ok: false; readonly error: AiError };

export function ok<T>(value: T): Result<T> {
  return { ok: true, value };
}

export function err<T>(code: AiErrorCode, message: string): Result<T> {
  return { ok: false, error: { code, message } };
}

export interface ChatMessage {
  readonly role: "user" | "assistant";
  readonly content: string;
}

export interface ChatContext {
  readonly locale: Locale;
  /** Already sanitized by the guard pipeline before reaching a provider. */
  readonly userText: string;
  readonly history: readonly ChatMessage[];
  /** Live snapshot for function-calling over telemetry. */
  readonly telemetry?: TelemetrySnapshot;
  /** Pinned server-side by the route — never accepted from the client. */
  readonly systemPrompt?: string;
  readonly signal?: AbortSignal;
}

export interface StructuredContext {
  readonly locale: Locale;
  /** Which canned/structured task this is (triage, announce, handover…). */
  readonly taskKind: string;
  readonly input: string;
  readonly telemetry?: TelemetrySnapshot;
  readonly signal?: AbortSignal;
}

export interface LLMProvider {
  readonly name: "mock" | "gemini";
  chat(context: ChatContext): Promise<Result<string>>;
  /** Raw structured output; the calling route zod-validates and falls back. */
  generateStructured(context: StructuredContext): Promise<Result<unknown>>;
  stream(context: ChatContext): AsyncGenerator<string>;
}
