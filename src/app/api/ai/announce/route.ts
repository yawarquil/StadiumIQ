import { NextResponse } from "next/server";
import { requireRole } from "@/lib/auth/guard";
import { z } from "zod";
import { getProvider } from "@/lib/ai";
import { announceResultSchema, mockAnnounce } from "@/lib/ai/announce";
import { sanitizeUserText } from "@/lib/ai/guards";
import { enforceAiRateLimit, sessionCookieHeader } from "@/lib/ai/http";
import { env } from "@/lib/env";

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
  const guard = await requireRole(request, ["staff"]);
  if (guard.denied) return guard.denied;

  const { denied, identity } = enforceAiRateLimit(request);
  if (denied) return denied;

  let raw: unknown;
  try {
    raw = await request.json();
  } catch {
    return NextResponse.json({ error: "invalid-json" }, { status: 400 });
  }
  const parsed = announceBodySchema.safeParse(raw);
  if (!parsed.success) {
    return NextResponse.json({ error: "invalid-body" }, { status: 400 });
  }

  const text = sanitizeUserText(parsed.data.text);
  let result = mockAnnounce(text);
  if (!env.mockAi) {
    const structured = await getProvider().generateStructured({
      locale: "en",
      taskKind: "announce",
      input: text,
    });
    if (structured.ok) {
      const validated = announceResultSchema.safeParse(structured.value);
      if (validated.success) result = validated.data;
    }
  }

  const headers = new Headers();
  if (identity.newSessionId !== null) {
    headers.set("Set-Cookie", sessionCookieHeader(identity.newSessionId));
  }
  return NextResponse.json({ result }, { headers });
}
