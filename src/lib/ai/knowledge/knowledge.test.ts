import { describe, expect, it } from "vitest";
import { KNOWLEDGE_BASE, getKnowledgeEntry } from "./index";
import { KB_ENTRIES_EN } from "./entries";
import { LOCALES } from "@/lib/i18n/types";

describe("knowledge base integrity", () => {
  it("composes every English entry", () => {
    expect(KNOWLEDGE_BASE).toHaveLength(KB_ENTRIES_EN.length);
    expect(KNOWLEDGE_BASE.length).toBeGreaterThanOrEqual(15);
  });

  it("has unique ids", () => {
    const ids = KNOWLEDGE_BASE.map((entry) => entry.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it("answers every entry in all six locales with substantive content", () => {
    for (const entry of KNOWLEDGE_BASE) {
      for (const locale of LOCALES) {
        const answer = entry.answer[locale];
        expect(answer, `${entry.id} missing ${locale}`).toBeDefined();
        expect(answer.trim().length, `${entry.id}:${locale} too short`).toBeGreaterThan(40);
      }
    }
  });

  it("provides localized keywords for the mock intent router in every locale", () => {
    for (const entry of KNOWLEDGE_BASE) {
      for (const locale of LOCALES) {
        const keywords = entry.keywords[locale];
        expect(keywords, `${entry.id} missing keywords for ${locale}`).toBeDefined();
        expect(keywords.length, `${entry.id}:${locale} needs >=4 keywords`).toBeGreaterThanOrEqual(
          4,
        );
        for (const keyword of keywords) {
          expect(keyword).toBe(keyword.toLowerCase());
          expect(keyword.trim().length).toBeGreaterThan(0);
        }
      }
    }
  });

  it("covers the topics the brief calls out by name", () => {
    const required = [
      "bag-policy",
      "re-entry",
      "halal-food",
      "vegetarian-vegan",
      "family-services",
      "wheelchair-loan",
      "sensory-room",
      "audio-commentary",
      "transit",
      "prohibited-items",
      "prayer-room",
    ];
    for (const id of required) {
      expect(getKnowledgeEntry(id), `missing required entry ${id}`).toBeDefined();
    }
  });

  it("returns undefined for unknown entries", () => {
    expect(getKnowledgeEntry("does-not-exist")).toBeUndefined();
  });
});
