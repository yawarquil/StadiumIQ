import { describe, expect, it } from "vitest";
import { chunkWords } from "./chunkText";

describe("chunkWords", () => {
  it("round-trips exactly: joined chunks reproduce the original text", () => {
    const text = "Gate C is congested.\nPlease   use Gate D — faster entry.";
    for (const size of [1, 4, 6]) {
      expect(chunkWords(text, size).join("")).toBe(text);
    }
  });

  it("caps every chunk at the requested word count", () => {
    const text = Array.from({ length: 23 }, (_, i) => `w${String(i)}`).join(" ");
    const chunks = chunkWords(text, 4);
    expect(chunks).toHaveLength(6); // ceil(23 / 4)
    for (const chunk of chunks) {
      expect(chunk.split(/\s+/).filter(Boolean).length).toBeLessThanOrEqual(4);
    }
  });

  it("handles a single word and empty-ish input", () => {
    expect(chunkWords("hola", 6)).toEqual(["hola"]);
    expect(chunkWords("", 4).join("")).toBe("");
  });
});
