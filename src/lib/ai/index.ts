import { type z } from "zod";
import { env } from "@/lib/env";
import { geminiProvider } from "./geminiProvider";
import { mockProvider } from "./mockProvider";
import { type LLMProvider } from "./provider";

/**
 * Provider selection — the zero-config rule.
 * No GEMINI_API_KEY → the deterministic MockProvider serves everything
 * (and the UI shows the "offline demo mode" banner). Server-side only.
 */
export function getProvider(): LLMProvider {
  return env.mockAi ? mockProvider : geminiProvider;
}

/**
 * Run a structured AI task and validate the output against its schema.
 *
 * Returns the validated value, or null whenever the provider declines (the
 * mock provider has no canned structured output), fails, or produces output
 * that does not satisfy the schema. Callers keep their deterministic
 * fallback either way — AI can only ever refine an answer, never corrupt
 * one. This is the single home of the generate → parse → validate pattern
 * the announce and triage routes previously each hand-rolled.
 */
export async function tryStructuredRefinement<T>(
  taskKind: string,
  input: string,
  schema: z.ZodType<T>,
  provider: LLMProvider = getProvider(),
): Promise<T | null> {
  const structured = await provider.generateStructured({ locale: "en", taskKind, input });
  if (!structured.ok) return null;
  const validated = schema.safeParse(structured.value);
  return validated.success ? validated.data : null;
}
