/**
 * Browser-side counterpart to the server request helpers: one fetch wrapper so
 * every async UI handles success, HTTP errors, throttling and network failure
 * the same way instead of re-writing try/catch + status branching per form.
 */

/** Result of a JSON API call: parsed data on success, or a status (0 = network failure) plus any Retry-After. */
export type ApiResult<T> =
  | { readonly ok: true; readonly data: T }
  | { readonly ok: false; readonly status: number; readonly retryAfterSeconds: number | null };

function retryAfterOf(response: Response): number | null {
  const header = response.headers.get("Retry-After");
  if (header === null) return null;
  const seconds = Number(header);
  return Number.isFinite(seconds) ? seconds : null;
}

async function request<T>(url: string, init: RequestInit): Promise<ApiResult<T>> {
  try {
    const response = await fetch(url, init);
    if (!response.ok) {
      return { ok: false, status: response.status, retryAfterSeconds: retryAfterOf(response) };
    }
    return { ok: true, data: (await response.json()) as T };
  } catch {
    // Network failure / abort — status 0 lets callers show a generic message.
    return { ok: false, status: 0, retryAfterSeconds: null };
  }
}

/** POST a JSON body and read a JSON response, normalized to an ApiResult. */
export function postJson<T>(
  url: string,
  body: unknown,
  signal?: AbortSignal,
): Promise<ApiResult<T>> {
  return request<T>(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
    ...(signal ? { signal } : {}),
  });
}

/** GET a JSON response (no-store), normalized to an ApiResult. */
export function getJson<T>(url: string): Promise<ApiResult<T>> {
  return request<T>(url, { cache: "no-store" });
}
