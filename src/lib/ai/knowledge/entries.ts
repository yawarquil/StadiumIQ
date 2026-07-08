import { type Locale } from "@/lib/i18n/types";

/**
 * Stadium knowledge base — English source entries.
 *
 * This content is authored for the StadiumIQ demo and describes THIS app's
 * simulated venue policies (consistent with the stadium model in
 * src/lib/simulation/stadium.ts). It intentionally makes no claim to be
 * official FIFA or MetLife Stadium guidance.
 *
 * Translations for the other five locales live in ./translations.ts and are
 * composed in ./index.ts; integrity of every entry × locale is enforced by
 * knowledge.test.ts.
 */

/** Topic bucket for a knowledge-base entry. */
export type KbCategory =
  | "entry"
  | "tickets"
  | "food"
  | "family"
  | "accessibility"
  | "faith"
  | "medical"
  | "transit"
  | "rules"
  | "services";

/** Locales that require translated content (everything except English). */
export type TranslatedLocale = Exclude<Locale, "en">;

/** One locale's answer + keywords for a KB entry. */
export interface KbTranslation {
  /** Localized answer shown to the fan. */
  readonly answer: string;
  /** Localized match keywords for the offline mock intent router. */
  readonly keywords: readonly string[];
}

/** All non-English translations of a KB entry, keyed by locale. */
export type KbTranslationMap = Readonly<
  Record<string, Readonly<Record<TranslatedLocale, KbTranslation>>>
>;

/** The English source of a KB entry before translations are merged. */
export interface KnowledgeEntryBase {
  readonly id: string;
  readonly category: KbCategory;
  /** English lowercase keywords for the mock intent router. */
  readonly keywords: readonly string[];
  /** English answer (canonical). */
  readonly answerEn: string;
}

/** The authored English knowledge base grounding the concierge. */
export const KB_ENTRIES_EN: readonly KnowledgeEntryBase[] = [
  {
    id: "gates-entry",
    category: "entry",
    keywords: [
      "gate",
      "gates",
      "entry",
      "entrance",
      "open",
      "opening",
      "doors",
      "which gate",
      "security",
      "screening",
    ],
    answerEn:
      "Gates A through H open three hours before kickoff. Your ticket shows a recommended gate, but any gate admits any ticket — the live queue board in this app shows which gate is fastest right now. All guests pass a walk-through security screening.",
  },
  {
    id: "bag-policy",
    category: "rules",
    keywords: [
      "bag",
      "bags",
      "backpack",
      "purse",
      "policy",
      "clear bag",
      "size",
      "locker",
      "luggage",
    ],
    answerEn:
      "Bags up to 35 × 40 × 15 cm are allowed and clear bags speed up screening. Larger bags, backpacks and luggage can't enter; paid storage lockers are outside Gates B and F. Medical and childcare bags are always allowed after inspection.",
  },
  {
    id: "re-entry",
    category: "rules",
    keywords: ["re-entry", "reentry", "leave", "exit", "come back", "return", "go out"],
    answerEn:
      "There is no general re-entry: once you exit, your ticket can't be scanned in again. Exceptions exist for medical situations and family emergencies — speak to a steward at the gate and they'll arrange an escorted re-entry.",
  },
  {
    id: "prohibited-items",
    category: "rules",
    keywords: [
      "prohibited",
      "banned",
      "forbidden",
      "allowed",
      "bring",
      "drone",
      "umbrella",
      "bottle",
      "flag",
      "flare",
      "weapon",
    ],
    answerEn:
      "Prohibited items include weapons of any kind, flares and fireworks, drones, glass bottles and cans, hard-sided coolers, poles over 1 m, and flags larger than 2 × 1.5 m. Sealed plastic water bottles up to 500 ml and small umbrellas are fine.",
  },
  {
    id: "tickets-help",
    category: "tickets",
    keywords: [
      "ticket",
      "tickets",
      "mobile",
      "qr",
      "transfer",
      "phone died",
      "battery",
      "box office",
      "resolution",
    ],
    answerEn:
      "Tickets are mobile-only: open your ticket wallet before reaching the gate and turn the brightness up. If your phone dies or a ticket won't scan, the Ticket Resolution desk at Gate A Guest Services can verify your identity and reissue entry.",
  },
  {
    id: "halal-food",
    category: "food",
    keywords: ["halal", "muslim", "zabiha", "meat", "shawarma", "kofta"],
    answerEn:
      "Certified halal food is available at the Halal Kitchen stand in every concourse (North, East, South and West). Popular picks are the chicken shawarma and the beef kofta wrap; the falafel bowl there is also vegan. This app's Food tab shows live pickup times.",
  },
  {
    id: "vegetarian-vegan",
    category: "food",
    keywords: ["vegetarian", "vegan", "plant", "meatless", "veggie", "gluten"],
    answerEn:
      "Every concourse has a Garden Stand with vegetarian and vegan mains — veggie burgers, vegan bowls and fresh juices — and most pizza and snack stands carry vegetarian options too. Filter any stand's menu by Halal, Vegetarian or Vegan in the Food tab.",
  },
  {
    id: "family-services",
    category: "family",
    keywords: [
      "family",
      "kids",
      "children",
      "baby",
      "stroller",
      "nursing",
      "wristband",
      "lost child",
    ],
    answerEn:
      "Family services at Gate A Guest Services include a nursing room, bottle warming and stroller check. Pick up a free child ID wristband there — write your phone number on it, and any steward can reunite you instantly if a child wanders.",
  },
  {
    id: "accessibility-services",
    category: "accessibility",
    keywords: [
      "accessible",
      "accessibility",
      "wheelchair",
      "disability",
      "elevator",
      "ramp",
      "companion",
      "service animal",
    ],
    answerEn:
      "Accessible seating platforms with companion seats are on every side of the bowl, served by elevators in all four concourses. Service animals are welcome. Turn on the step-free option in this app's Navigate tab for routes that avoid stairs entirely.",
  },
  {
    id: "wheelchair-loan",
    category: "accessibility",
    keywords: ["wheelchair", "loan", "borrow", "rent", "mobility", "assistance", "escort"],
    answerEn:
      "Free wheelchair loans and mobility escorts are available at Guest Services beside Gates A, C, E and G — no booking needed, just a photo ID as deposit. A steward can push you to your seat and collect you after the final whistle if you wish.",
  },
  {
    id: "sensory-room",
    category: "accessibility",
    keywords: ["sensory", "autism", "quiet", "noise", "overwhelmed", "calm", "ear defenders"],
    answerEn:
      "A staffed sensory room with dimmed lighting, calming tools and live match view is on the North Concourse next to Gate A Guest Services. Free ear defenders are available there and at every first aid post. No appointment needed.",
  },
  {
    id: "audio-commentary",
    category: "accessibility",
    keywords: [
      "audio",
      "descriptive",
      "commentary",
      "blind",
      "low vision",
      "headset",
      "hearing",
      "loop",
    ],
    answerEn:
      "Audio-descriptive commentary headsets for blind and low-vision fans are free to borrow at Gate A and Gate E Guest Services. All service counters have hearing loops — look for the ear symbol.",
  },
  {
    id: "prayer-room",
    category: "faith",
    keywords: ["prayer", "pray", "mosque", "salah", "worship", "multi-faith", "quiet room", "wudu"],
    answerEn:
      "The multi-faith prayer room is on the West Concourse beside Gate G, open from gates until one hour after full time, with ablution facilities next door. The Navigate tab routes you there from any point in the stadium.",
  },
  {
    id: "first-aid",
    category: "medical",
    keywords: [
      "first aid",
      "medic",
      "medical",
      "doctor",
      "nurse",
      "injury",
      "sick",
      "medication",
      "defibrillator",
    ],
    answerEn:
      "First aid posts staffed by paramedics are on all four concourses — North, East, South and West — marked with a white cross in this app's map. For emergencies, alert the nearest steward and help will come to you. You may bring personal medication with a matching prescription label.",
  },
  {
    id: "transit",
    category: "transit",
    keywords: [
      "train",
      "rail",
      "bus",
      "transit",
      "subway",
      "parking",
      "rideshare",
      "taxi",
      "getting home",
      "station",
    ],
    answerEn:
      "The rail station sits by the East plaza outside Gate C, with trains every 10 minutes for two hours after full time. Shuttle buses leave from the South plaza, and the rideshare zone is beyond the West parking lots. After the match, expect the biggest crowds at Gate C — this app suggests quieter exits in real time.",
  },
  {
    id: "lost-found",
    category: "services",
    keywords: ["lost", "found", "phone", "wallet", "keys", "missing", "item", "property"],
    answerEn:
      "Lost & Found is at Gate E Guest Services during the event. Report a lost item to any steward or file it after the match through the venue website; found items are held for 30 days.",
  },
];
