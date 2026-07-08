import { type Locale } from "@/lib/i18n/types";
import { type TelemetrySnapshot } from "@/lib/telemetry/types";

/**
 * The single LLM contract every AI feature talks to.
 *
 * Two implementations exist: GeminiProvider (server route handlers only) and
 * MockProvider (deterministic, network-free — the zero-config default and
 * the target of every automated test). Both stream, chat and produce
 * structured output through this interface, so features never know which
 * brain is behind them.
 */

/** Typed failure modes an LLM call can return (never raw provider errors). */
export type AiErrorCode =
  | "timeout"
  | "provider"
  | "parse"
  | "aborted"
  | "rate-limited"
  | "unsupported"
  | "tool-not-allowed"
  | "invalid-args";

/** A typed, user-safe AI failure with a localizable code. */
export interface AiError {
  readonly code: AiErrorCode;
  readonly message: string;
}

/** Uniform result type used across the AI layer (no thrown control flow). */
export type Result<T> =
  { readonly ok: true; readonly value: T } | { readonly ok: false; readonly error: AiError };

/** Wrap a successful value in the Result envelope. */
export function ok<T>(value: T): Result<T> {
  return { ok: true, value };
}

/** Wrap a typed failure in the Result envelope. */
export function err<T>(code: AiErrorCode, message: string): Result<T> {
  return { ok: false, error: { code, message } };
}

/** One turn of concierge chat history. */
export interface ChatMessage {
  readonly role: "user" | "assistant";
  readonly content: string;
}

/** Everything a provider needs to answer a concierge turn. */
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

/** Input for a structured (schema-constrained) generation task. */
export interface StructuredContext {
  readonly locale: Locale;
  /** Which canned/structured task this is (triage, announce, handover…). */
  readonly taskKind: string;
  readonly input: string;
  readonly telemetry?: TelemetrySnapshot;
  readonly signal?: AbortSignal;
}

/** The single seam both Mock and Gemini implement — the app depends only on this. */
export interface LLMProvider {
  readonly name: "mock" | "gemini";
  chat(context: ChatContext): Promise<Result<string>>;
  /** Raw structured output; the calling route zod-validates and falls back. */
  generateStructured(context: StructuredContext): Promise<Result<unknown>>;
  stream(context: ChatContext): AsyncGenerator<string>;
}
