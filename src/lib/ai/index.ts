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
