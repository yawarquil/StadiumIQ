import { describe, expect, it } from "vitest";
import { gateReferencePattern } from "./gateParsing";

describe("gateReferencePattern", () => {
  it("captures the gate letter after the English word", () => {
    expect(gateReferencePattern().exec("head to gate C")?.[1]).toBe("C");
  });

  it.each([
    ["Spanish", "usa la puerta d"],
    ["French", "porte E"],
    ["German", "Tor f"],
    ["Portuguese", "portão g"],
    ["Arabic", "البوابة a"],
  ])("recognizes the %s gate word", (_locale, text) => {
    expect(gateReferencePattern().test(text)).toBe(true);
  });

  it("returns a fresh instance each call so lastIndex never leaks between callers", () => {
    const a = gateReferencePattern("gi");
    const b = gateReferencePattern("gi");
    expect(a).not.toBe(b);
    a.exec("gate a gate b");
    expect(b.lastIndex).toBe(0);
  });

  it("extracts every reference under the global flag", () => {
    const letters = [..."gate a and gate b".matchAll(gateReferencePattern("gi"))].map((m) => m[1]);
    expect(letters).toEqual(["a", "b"]);
  });

  it("ignores letters outside the A–H gate range", () => {
    expect(gateReferencePattern().test("gate z")).toBe(false);
  });
});
