import { NextResponse } from "next/server";
import { type z } from "zod";

/**
 * Shared request/response plumbing for every route handler, so the whole API
 * fails the same way: one error-body shape (`{ error: <code> }`) and one
 * JSON-parse + zod-validation path, defined once instead of copied per route.
 */

/** Uniform error response: a machine-readable code and matching HTTP status. */
export function jsonError(
  code: string,
  status: number,
  headers?: HeadersInit,
): NextResponse {
  return NextResponse.json({ error: code }, { status, ...(headers ? { headers } : {}) });
}

/** Uniform 429 for every throttle (AI, login-per-IP, login-per-account): one body shape and a matching `Retry-After` header. */
export function rateLimited(retryAfterSeconds: number): NextResponse {
  return NextResponse.json(
    { error: "rate-limited", retryAfterSeconds },
    { status: 429, headers: { "Retry-After": String(retryAfterSeconds) } },
  );
}

/** Discriminated result of parsing a request body: data on success, a ready-to-return response on failure. */
export type ParsedBody<T> = { readonly ok: true; readonly data: T } | { readonly ok: false; readonly error: NextResponse };

/**
 * Read and validate a JSON request body against a zod schema, collapsing the
 * two failure modes every route shares — unparseable JSON and schema
 * violations — into one typed `invalid-json` / `invalid-body` response so no
 * handler re-implements (or accidentally varies) that boilerplate.
 */
export async function readJsonBody<T>(
  request: Request,
  schema: z.ZodType<T>,
): Promise<ParsedBody<T>> {
  let raw: unknown;
  try {
    raw = await request.json();
  } catch {
    return { ok: false, error: jsonError("invalid-json", 400) };
  }
  const parsed = schema.safeParse(raw);
  if (!parsed.success) {
    return { ok: false, error: jsonError("invalid-body", 400) };
  }
  return { ok: true, data: parsed.data };
}
