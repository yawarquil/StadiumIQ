import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { guardedStream, type StreamEvent } from "./streaming";

async function collect(events: AsyncGenerator<StreamEvent>): Promise<StreamEvent[]> {
  const collected: StreamEvent[] = [];
  for await (const event of events) collected.push(event);
  return collected;
}

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
});

describe("guardedStream", () => {
  it("passes chunks through on the happy path", async () => {
    async function* source(): AsyncGenerator<string> {
      await Promise.resolve();
      yield "Hello";
      yield " world";
    }

    const events = await collect(
      guardedStream(() => source(), { timeoutMs: 15_000, maxAttempts: 2, retryDelayMs: 500 }),
    );

    expect(events).toEqual([
      { type: "chunk", text: "Hello" },
      { type: "chunk", text: " world" },
    ]);
  });

  it("times out a source that never yields, then retries once", async () => {
    let attempts = 0;
    const factory = (): AsyncGenerator<string> => {
      attempts += 1;
      if (attempts === 1) {
        // Never yields.
        return (async function* stalled() {
          await new Promise(() => undefined);
          yield "unreachable";
        })();
      }
      return (async function* healthy() {
        await Promise.resolve();
        yield "recovered";
      })();
    };

    const iterator = guardedStream(factory, {
      timeoutMs: 15_000,
      maxAttempts: 2,
      retryDelayMs: 500,
    });
    const resultPromise = collect(iterator);
    await vi.advanceTimersByTimeAsync(15_000 + 500 + 10);
    const events = await resultPromise;

    expect(attempts).toBe(2);
    expect(events).toEqual([{ type: "chunk", text: "recovered" }]);
  });

  it("does not retry once chunks have been delivered; reports a stream error", async () => {
    let attempts = 0;
    const factory = (): AsyncGenerator<string> => {
      attempts += 1;
      return (async function* failing() {
        yield "partial";
        await Promise.resolve();
        throw new Error("upstream died");
      })();
    };

    const events = await collect(
      guardedStream(factory, { timeoutMs: 15_000, maxAttempts: 2, retryDelayMs: 500 }),
    );

    expect(attempts).toBe(1);
    expect(events[0]).toEqual({ type: "chunk", text: "partial" });
    expect(events[events.length - 1]).toEqual({ type: "error", code: "provider" });
  });

  it("reports a timeout error when every attempt stalls", async () => {
    const factory = (): AsyncGenerator<string> =>
      (async function* stalled() {
        await new Promise(() => undefined);
        yield "unreachable";
      })();

    const iterator = guardedStream(factory, {
      timeoutMs: 1_000,
      maxAttempts: 2,
      retryDelayMs: 100,
    });
    const resultPromise = collect(iterator);
    await vi.advanceTimersByTimeAsync(1_000 + 100 + 1_000 + 10);
    const events = await resultPromise;

    expect(events).toEqual([{ type: "error", code: "timeout" }]);
  });
});
