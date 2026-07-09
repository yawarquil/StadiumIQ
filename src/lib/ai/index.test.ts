// @vitest-environment node
import { describe, expect, it } from "vitest";
import { z } from "zod";
import { getProvider, tryStructuredRefinement } from "./index";
import { err, ok, type LLMProvider, type Result } from "./provider";

const resultSchema = z.strictObject({ severity: z.string() });

/** Provider stub whose structured output is fixed for the test. */
function providerReturning(result: Result<unknown>): LLMProvider {
  return {
    name: "mock",
    chat: () => Promise.resolve(err("unsupported", "not under test")),
    generateStructured: () => Promise.resolve(result),
    // eslint-disable-next-line @typescript-eslint/require-await -- interface parity with the network provider
    async *stream() {
      yield "";
    },
  };
}

describe("getProvider", () => {
  it("selects the deterministic mock provider in zero-config mode", () => {
    expect(getProvider().name).toBe("mock");
  });
});

describe("tryStructuredRefinement", () => {
  it("returns the validated value when the output satisfies the schema", async () => {
    const provider = providerReturning(ok({ severity: "P1" }));
    const refined = await tryStructuredRefinement("triage", "input", resultSchema, provider);
    expect(refined).toEqual({ severity: "P1" });
  });

  it("returns null when the provider fails", async () => {
    const provider = providerReturning(err("provider", "boom"));
    expect(await tryStructuredRefinement("triage", "input", resultSchema, provider)).toBeNull();
  });

  it("returns null when the output fails schema validation", async () => {
    const provider = providerReturning(ok({ unexpected: true }));
    expect(await tryStructuredRefinement("triage", "input", resultSchema, provider)).toBeNull();
  });

  it("declines in zero-config mock mode (no canned structured output)", async () => {
    expect(await tryStructuredRefinement("announce", "input", resultSchema)).toBeNull();
  });
});
