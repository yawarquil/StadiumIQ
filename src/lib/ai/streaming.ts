/**
 * Streaming guard: per-chunk timeout + single retry with backoff.
 *
 * Wraps any provider stream. If the source produces nothing before the
 * timeout, it is abandoned and retried (once, after a delay). Once ANY chunk
 * has been delivered, failures surface as an error event instead of a retry
 * so users never see the answer restart.
 */

/** Why a guarded stream ended early (timeout, provider, aborted). */
export type StreamErrorCode = "timeout" | "provider" | "aborted";

/** A chunk of streamed text or a terminal typed error. */
export type StreamEvent =
  | { readonly type: "chunk"; readonly text: string }
  | { readonly type: "error"; readonly code: StreamErrorCode };

/** Timeout/retry/abort controls wrapping a provider stream. */
export interface GuardOptions {
  /** Max quiet time between chunks. */
  readonly timeoutMs: number;
  /** Total attempts (1 = no retry). */
  readonly maxAttempts: number;
  /** Backoff before a retry. */
  readonly retryDelayMs: number;
  readonly signal?: AbortSignal;
}

const TIMEOUT = Symbol("timeout");

async function nextOrTimeout<T>(
  promise: Promise<T>,
  timeoutMs: number,
): Promise<T | typeof TIMEOUT> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    return await Promise.race([
      promise,
      new Promise<typeof TIMEOUT>((resolve) => {
        timer = setTimeout(() => {
          resolve(TIMEOUT);
        }, timeoutMs);
      }),
    ]);
  } finally {
    clearTimeout(timer);
  }
}

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => {
    setTimeout(resolve, ms);
  });
}

/**
 * Drain one attempt's source until it finishes, stalls or aborts.
 * Returns "retry" when the stall is retryable (nothing yielded yet and
 * attempts remain), "finished" otherwise.
 */
async function* runAttempt(
  source: AsyncGenerator<string>,
  canRetry: boolean,
  options: GuardOptions,
): AsyncGenerator<StreamEvent, "retry" | "finished"> {
  let yieldedAny = false;
  while (true) {
    if (options.signal?.aborted) {
      yield { type: "error", code: "aborted" };
      return "finished";
    }
    const next = await nextOrTimeout(source.next(), options.timeoutMs);

    if (next === TIMEOUT) {
      // Abandon the stalled source; don't await its cleanup.
      void source.return(undefined).catch(() => undefined);
      if (!yieldedAny && canRetry) return "retry";
      yield { type: "error", code: "timeout" };
      return "finished";
    }

    if (next.done) return "finished";
    yieldedAny = true;
    yield { type: "chunk", text: next.value };
  }
}

/** Run a provider stream under timeout/retry protection. */
export async function* guardedStream(
  factory: () => AsyncGenerator<string>,
  options: GuardOptions,
): AsyncGenerator<StreamEvent> {
  for (let attempt = 1; attempt <= options.maxAttempts; attempt++) {
    try {
      const outcome = yield* runAttempt(factory(), attempt < options.maxAttempts, options);
      if (outcome === "finished") return;
      await delay(options.retryDelayMs); // retry with a fresh source
    } catch {
      yield { type: "error", code: "provider" };
      return;
    }
  }
  // All attempts stalled before the loop could report — defensive.
  /* v8 ignore next */
  yield { type: "error", code: "timeout" };
}
