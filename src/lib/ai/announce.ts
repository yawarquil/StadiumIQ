import { z } from "zod";

/**
 * PA Announcement Studio brain.
 *
 * Mock mode recognizes the common stadium announcement intents and fills
 * professionally authored translations for all six locales (gate letters and
 * numbers are carried through as slots). Unrecognized free-form text is NOT
 * fake-translated: it passes through in English with an explicit review
 * note — Gemini mode handles free-form translation. Either way the result
 * validates against `announceResultSchema` (Gemini output falls back to this
 * mock on validation failure).
 */

/** Runtime guard for PA translation output before it can be broadcast. */
export const announceResultSchema = z.strictObject({
  translations: z.strictObject({
    en: z.string().min(1),
    es: z.string().min(1),
    fr: z.string().min(1),
    ar: z.string().min(1),
    pt: z.string().min(1),
    de: z.string().min(1),
  }),
  toneCheck: z.strictObject({
    verdict: z.enum(["clear", "review"]),
    notes: z.array(z.string()),
  }),
});

/** Six-locale PA translation plus its tone-check verdict. */
export type AnnounceResult = z.infer<typeof announceResultSchema>;

type Translations = AnnounceResult["translations"];

function fill(template: Translations, slots: Readonly<Record<string, string>>): Translations {
  const apply = (text: string): string =>
    text.replace(/\{(\w+)\}/g, (match, key: string) =>
      Object.hasOwn(slots, key) ? (slots[key] ?? match) : match,
    );
  return {
    en: apply(template.en),
    es: apply(template.es),
    fr: apply(template.fr),
    ar: apply(template.ar),
    pt: apply(template.pt),
    de: apply(template.de),
  };
}

interface AnnouncementTemplate {
  readonly id: string;
  readonly pattern: RegExp;
  readonly translations: Translations;
}

/** Authored announcement bank — the offline "AI translations". */
const TEMPLATES: readonly AnnouncementTemplate[] = [
  {
    id: "gate-congestion",
    pattern: /congest|crowded|busy|full|overload/i,
    translations: {
      en: "Gate {g} is currently congested. For faster entry, please use Gate {alt}.",
      es: "La Puerta {g} está congestionada. Para entrar más rápido, usa la Puerta {alt}.",
      fr: "La Porte {g} est actuellement saturée. Pour entrer plus vite, utilisez la Porte {alt}.",
      ar: "البوابة {g} مزدحمة حاليًا. لدخول أسرع، يُرجى استخدام البوابة {alt}.",
      pt: "O Portão {g} está congestionado. Para entrar mais rápido, use o Portão {alt}.",
      de: "Tor {g} ist derzeit überfüllt. Für schnelleren Einlass nutzen Sie bitte Tor {alt}.",
    },
  },
  {
    id: "kickoff-delay",
    pattern: /delay|postpon|later than/i,
    translations: {
      en: "Kickoff is delayed by {n} minutes. Please stay in your area and follow steward guidance.",
      es: "El saque inicial se retrasa {n} minutos. Permanece en tu zona y sigue las indicaciones del personal.",
      fr: "Le coup d'envoi est retardé de {n} minutes. Restez dans votre zone et suivez les consignes des stadiers.",
      ar: "تأخرت ضربة البداية {n} دقيقة. يُرجى البقاء في منطقتكم واتباع تعليمات المنظمين.",
      pt: "O pontapé inicial está atrasado em {n} minutos. Permaneça na sua área e siga as orientações dos fiscais.",
      de: "Der Anstoß verzögert sich um {n} Minuten. Bitte bleiben Sie in Ihrem Bereich und folgen Sie den Ordnern.",
    },
  },
  {
    id: "lost-child",
    pattern: /lost (child|kid|boy|girl)|missing child/i,
    translations: {
      en: "If you are separated from your child, please contact the nearest steward. Reunions are handled at Gate A Guest Services.",
      es: "Si te has separado de tu hijo o hija, contacta al miembro del personal más cercano. Los reencuentros se gestionan en Servicios al Cliente de la Puerta A.",
      fr: "Si vous êtes séparé de votre enfant, contactez le stadier le plus proche. Les retrouvailles sont organisées aux Services aux Visiteurs de la Porte A.",
      ar: "إذا انفصلتم عن طفلكم، يُرجى التواصل مع أقرب منظم. تتم إجراءات لمّ الشمل في خدمات الضيوف عند البوابة A.",
      pt: "Se você se separou do seu filho, procure o fiscal mais próximo. Os reencontros são organizados no Atendimento ao Torcedor do Portão A.",
      de: "Falls Sie von Ihrem Kind getrennt wurden, wenden Sie sich an den nächsten Ordner. Zusammenführungen erfolgen beim Gästeservice an Tor A.",
    },
  },
  {
    id: "halftime-offer",
    pattern: /halftime|half-time|half time/i,
    translations: {
      en: "It's halftime. All concourse stands are open — halal, vegetarian and vegan options are available in every quadrant.",
      es: "Es el entretiempo. Todos los puestos de las explanadas están abiertos — hay opciones halal, vegetarianas y veganas en cada zona.",
      fr: "C'est la mi-temps. Tous les stands des coursives sont ouverts — options halal, végétariennes et véganes dans chaque zone.",
      ar: "حان وقت الاستراحة. جميع أكشاك الممرات مفتوحة — تتوفر خيارات حلال ونباتية في كل قسم.",
      pt: "É o intervalo. Todas as barracas dos saguões estão abertas — há opções halal, vegetarianas e veganas em todos os setores.",
      de: "Es ist Halbzeit. Alle Stände auf den Umläufen sind geöffnet — Halal-, vegetarische und vegane Optionen in jedem Bereich.",
    },
  },
  {
    id: "egress-guidance",
    pattern: /after the (match|game)|exit|leaving|egress|rail|train|full[- ]time/i,
    translations: {
      en: "After the final whistle, trains depart every 10 minutes from the East station. Quieter exits are available via Gates F, G and H.",
      es: "Tras el pitido final, los trenes salen cada 10 minutos desde la estación Este. Las salidas más tranquilas son las Puertas F, G y H.",
      fr: "Après le coup de sifflet final, les trains partent toutes les 10 minutes de la gare Est. Les sorties les plus fluides sont les Portes F, G et H.",
      ar: "بعد صافرة النهاية، تنطلق القطارات كل 10 دقائق من المحطة الشرقية. المخارج الأقل ازدحامًا هي البوابات F وG وH.",
      pt: "Após o apito final, os trens partem a cada 10 minutos da estação Leste. As saídas mais tranquilas são os Portões F, G e H.",
      de: "Nach dem Schlusspfiff fahren die Züge alle 10 Minuten vom Ostbahnhof. Ruhigere Ausgänge sind die Tore F, G und H.",
    },
  },
  {
    id: "welcome",
    pattern: /welcome|bienvenid|willkommen/i,
    translations: {
      en: "Welcome to the FIFA World Cup 2026 Final. Gates are open — stewards in yellow are happy to help you find your way.",
      es: "Bienvenidos a la Final de la Copa Mundial de la FIFA 2026. Las puertas están abiertas — el personal de amarillo te ayudará con gusto.",
      fr: "Bienvenue à la Finale de la Coupe du Monde de la FIFA 2026. Les portes sont ouvertes — les stadiers en jaune se feront un plaisir de vous aider.",
      ar: "مرحبًا بكم في نهائي كأس العالم FIFA 2026. البوابات مفتوحة — والمنظمون باللون الأصفر يسعدهم مساعدتكم.",
      pt: "Bem-vindos à Final da Copa do Mundo FIFA 2026. Os portões estão abertos — os fiscais de amarelo terão prazer em ajudar.",
      de: "Willkommen zum Finale der FIFA Fussball-Weltmeisterschaft 2026. Die Tore sind geöffnet — die Ordner in Gelb helfen Ihnen gern.",
    },
  },
];

const GATE_LETTER = /(?:gate|puerta|porte|tor|portão)\s*([a-h])\b/gi;
const NUMBER = /\b(\d{1,3})\b/;

/** Detect intent + fill slots. Null when no template matches. */
export function matchAnnouncementTemplate(
  text: string,
): { templateId: string; translations: Translations } | null {
  const template = TEMPLATES.find((candidate) => candidate.pattern.test(text));
  if (!template) return null;

  const letters = [...text.matchAll(GATE_LETTER)].map((match) => (match[1] ?? "").toUpperCase());
  const first = letters[0] ?? "C";
  const second = letters.find((letter) => letter !== first) ?? neighborGate(first);
  const minutes = NUMBER.exec(text)?.[1] ?? "15";

  return {
    templateId: template.id,
    translations: fill(template.translations, { g: first, alt: second, n: minutes }),
  };
}

function neighborGate(letter: string): string {
  const order = ["A", "B", "C", "D", "E", "F", "G", "H"];
  const index = order.indexOf(letter);
  /* v8 ignore next -- letter is always parsed from [a-h]. */
  if (index === -1) return "D";
  return order[(index + 1) % order.length] ?? "D";
}

/** Rule-based tone review. */
export function toneCheckFor(text: string): AnnounceResult["toneCheck"] {
  const notes: string[] = [];
  const letters = text.replace(/[^a-zA-Z]/g, "");
  const upper = letters.replace(/[^A-Z]/g, "");
  if (letters.length > 20 && upper.length / letters.length > 0.4) {
    notes.push("Avoid all-caps — screen readers and signage read calmer in sentence case.");
  }
  if (text.length > 200) {
    notes.push("Keep announcements under 200 characters so PA delivery stays clear.");
  }
  if (/panic|evacuate|emergency/i.test(text)) {
    notes.push("Safety-critical wording — route through the safety officer's approved scripts.");
  }
  return { verdict: notes.length === 0 ? "clear" : "review", notes };
}

/** Deterministic announce pipeline (offline mode + Gemini fallback). */
export function mockAnnounce(text: string): AnnounceResult {
  const matched = matchAnnouncementTemplate(text);
  if (matched) {
    return { translations: matched.translations, toneCheck: toneCheckFor(text) };
  }
  const tone = toneCheckFor(text);
  return {
    translations: { en: text, es: text, fr: text, ar: text, pt: text, de: text },
    toneCheck: {
      verdict: "review",
      notes: [
        ...tone.notes,
        "Offline demo mode couldn't recognize this announcement — the English text would be broadcast to all locales. Connect Gemini for free-form translation.",
      ],
    },
  };
}

