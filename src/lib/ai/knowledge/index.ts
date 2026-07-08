import { LOCALES, type Locale } from "@/lib/i18n/types";
import { KB_ENTRIES_EN, type KbCategory } from "./entries";
import { KB_TRANSLATIONS } from "./translations";

/**
 * Composed stadium knowledge base: English source entries merged with the
 * five translated locales. Composition fails fast at module load if any
 * entry is missing a translation, and knowledge.test.ts asserts integrity of
 * every entry × locale.
 */

/** A fully-composed KB entry with all six locales. */
export interface KnowledgeEntry {
  readonly id: string;
  readonly category: KbCategory;
  /** Localized intent keywords for the offline mock router, per locale. */
  readonly keywords: Readonly<Record<Locale, readonly string[]>>;
  /** Localized fan-facing answer, per locale. */
  readonly answer: Readonly<Record<Locale, string>>;
}

function composeEntries(): readonly KnowledgeEntry[] {
  return KB_ENTRIES_EN.map((base) => {
    const translations = KB_TRANSLATIONS[base.id];
    /* v8 ignore next 3 -- unreachable: knowledge.test.ts proves every entry has all-locale translations */
    if (!translations) {
      throw new Error(`knowledge base: entry ${base.id} has no translations`);
    }
    const keywords = { en: base.keywords } as Record<Locale, readonly string[]>;
    const answer = { en: base.answerEn } as Record<Locale, string>;
    for (const locale of LOCALES) {
      if (locale === "en") continue;
      const translation = translations[locale];
      keywords[locale] = translation.keywords;
      answer[locale] = translation.answer;
    }
    return { id: base.id, category: base.category, keywords, answer };
  });
}

/** The composed, all-locale knowledge base the concierge answers from. */
export const KNOWLEDGE_BASE: readonly KnowledgeEntry[] = composeEntries();

/** Look up a composed KB entry by id (undefined if unknown). */
export function getKnowledgeEntry(id: string): KnowledgeEntry | undefined {
  return KNOWLEDGE_BASE.find((entry) => entry.id === id);
}
