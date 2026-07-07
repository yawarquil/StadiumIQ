import { describe, expect, it } from "vitest";
import { getProvider } from "./index";
import { buildConciergeSystemPrompt, wrapUserText } from "./prompts";

describe("buildConciergeSystemPrompt", () => {
  it("pins scope, language and the knowledge digest server-side", () => {
    const prompt = buildConciergeSystemPrompt("es");

    expect(prompt).toContain("Español");
    expect(prompt).toContain("[halal-food]");
    expect(prompt).toContain("[bag-policy]");
    expect(prompt).toContain("simulated");
    expect(prompt).toContain("<user_input>");
  });

  it("differs per locale only in the language instruction", () => {
    const en = buildConciergeSystemPrompt("en");
    const ar = buildConciergeSystemPrompt("ar");
    expect(en).not.toBe(ar);
    expect(ar).toContain("العربية");
  });
});

describe("wrapUserText", () => {
  it("fences sanitized user text in the delimiter", () => {
    expect(wrapUserText("hello")).toBe("<user_input>\nhello\n</user_input>");
  });
});

describe("getProvider (zero-config rule)", () => {
  it("selects the mock provider when no GEMINI_API_KEY is set", () => {
    // The test environment never sets GEMINI_API_KEY.
    expect(getProvider().name).toBe("mock");
  });
});
