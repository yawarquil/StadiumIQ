import { type NextResponse } from "next/server";
import { z } from "zod";
import { tryStructuredRefinement } from "@/lib/ai";
import { announceResultSchema, mockAnnounce } from "@/lib/ai/announce";
import { sanitizeUserText } from "@/lib/ai/guards";
import { admitAiRequest, aiJsonResponse } from "@/lib/ai/http";

export const dynamic = "force-dynamic";

const announceBodySchema = z.strictObject({
  text: z.string().min(5).max(300),
});

/**
 * PA Announcement Studio: English draft in → six locales + tone check out.
 * Gemini output is zod-validated and falls back to the deterministic
 * template engine, so ops always reviews a schema-valid result.
 */
export async function POST(request: Request): Promise<NextResponse> {
  const gate = await admitAiRequest(request, ["staff"], announceBodySchema);
  if (gate.denied) return gate.denied;

  const text = sanitizeUserText(gate.data.text);
  const refined = await tryStructuredRefinement("announce", text, announceResultSchema);
  const result = refined ?? mockAnnounce(text);

  return aiJsonResponse(gate.identity, { result });
}
