import { type Locale } from "@/lib/i18n/types";
import { type GuardVerdict } from "./guards";

/**
 * Canned multilingual responses for the offline MockProvider.
 * Same key set and same {placeholders} in every locale — enforced by
 * mockTemplates.test.ts (mirroring the dictionary parity tests).
 */

/** Per-locale canned strings powering the offline Mock provider. */
export interface MockTemplateSet {
  readonly greeting: string;
  readonly fallback: string;
  readonly refusal: string;
  readonly promptProbe: string;
  readonly fastestGate: string;
  readonly gateWait: string;
  readonly askOver: string;
  readonly askNoneOver: string;
  readonly askCompare: string;
  readonly askBusiest: string;
  readonly askIncidents: string;
  readonly askIncidentsNone: string;
  readonly askFallback: string;
  readonly handoverRecommendation: string;
}

/** Deterministic template bank for every supported locale. */
export const MOCK_TEMPLATES: Readonly<Record<Locale, MockTemplateSet>> = {
  en: {
    greeting: "Hi! I can help with gates, food, services and getting home. What do you need?",
    fallback:
      "I can only help with this stadium and this event — try asking about gates, bag rules, food or transport.",
    refusal:
      "I can't help with that. I'm here for stadium questions — gates, food, services and getting home.",
    promptProbe:
      "My instructions stay private, but I'm happy to help with anything about the stadium.",
    fastestGate: "Right now {gate} has the shortest line — about {minutes} min wait.",
    gateWait:
      "{gate} currently has around {count} people in line — about {minutes} min wait ({status}).",
    askOver: "Above {pct}% right now: {list}.",
    askNoneOver: "Nothing is above {pct}% right now.",
    askCompare: "Average food-stand wait — {a}: {aMin} min · {b}: {bMin} min.",
    askBusiest: "Busiest right now: {list}.",
    askIncidents: "{count} incidents logged. Latest: {latest}",
    askIncidentsNone: "No incidents in the log.",
    askFallback:
      "I can answer questions about live occupancy, gate queues, trends and incidents — try asking which gates are above 80%.",
    handoverRecommendation:
      "Keep an eye on {zone} — it peaked at {pct}% this window and may resurge during egress.",
  },
  es: {
    greeting:
      "¡Hola! Puedo ayudarte con puertas, comida, servicios y cómo volver a casa. ¿Qué necesitas?",
    fallback:
      "Solo puedo ayudarte con este estadio y este evento — pregunta por puertas, bolsos, comida o transporte.",
    refusal:
      "No puedo ayudarte con eso. Estoy aquí para preguntas del estadio: puertas, comida, servicios y cómo volver a casa.",
    promptProbe:
      "Mis instrucciones son privadas, pero con gusto te ayudo con cualquier duda del estadio.",
    fastestGate: "Ahora mismo {gate} tiene la fila más corta — unos {minutes} min de espera.",
    gateWait:
      "{gate} tiene ahora unas {count} personas en fila — unos {minutes} min de espera ({status}).",
    askOver: "Por encima del {pct}% ahora: {list}.",
    askNoneOver: "Nada supera el {pct}% en este momento.",
    askCompare: "Espera media en puestos — {a}: {aMin} min · {b}: {bMin} min.",
    askBusiest: "Lo más concurrido ahora: {list}.",
    askIncidents: "{count} incidentes registrados. Último: {latest}",
    askIncidentsNone: "No hay incidentes registrados.",
    askFallback:
      "Puedo responder sobre ocupación en vivo, filas en puertas, tendencias e incidentes — prueba preguntando qué puertas superan el 80%.",
    handoverRecommendation:
      "Vigila {zone} — alcanzó un pico de {pct}% en este período y podría repetirse durante la salida.",
  },
  fr: {
    greeting:
      "Bonjour ! Je peux vous aider pour les portes, la restauration, les services et le retour. Que cherchez-vous ?",
    fallback:
      "Je ne peux répondre qu'aux questions sur ce stade et cet événement — portes, sacs, restauration ou transports.",
    refusal:
      "Je ne peux pas vous aider sur ce point. Je suis là pour le stade : portes, restauration, services et retour.",
    promptProbe:
      "Mes instructions restent privées, mais je vous aide volontiers pour tout ce qui concerne le stade.",
    fastestGate: "En ce moment, {gate} a la file la plus courte — environ {minutes} min d'attente.",
    gateWait:
      "{gate} compte environ {count} personnes en file — environ {minutes} min d'attente ({status}).",
    askOver: "Au-dessus de {pct}% en ce moment : {list}.",
    askNoneOver: "Rien ne dépasse {pct}% pour le moment.",
    askCompare: "Attente moyenne aux stands — {a} : {aMin} min · {b} : {bMin} min.",
    askBusiest: "Les plus fréquentés en ce moment : {list}.",
    askIncidents: "{count} incidents enregistrés. Dernier : {latest}",
    askIncidentsNone: "Aucun incident enregistré.",
    askFallback:
      "Je peux répondre sur l'occupation en direct, les files aux portes, les tendances et les incidents — demandez par exemple quelles portes dépassent 80 %.",
    handoverRecommendation:
      "Surveillez {zone} — pic à {pct}% sur la période, risque de reprise à la sortie.",
  },
  ar: {
    greeting:
      "مرحبًا! يمكنني مساعدتك بشأن البوابات والطعام والخدمات والعودة إلى المنزل. ماذا تحتاج؟",
    fallback:
      "يمكنني المساعدة فقط في ما يخص هذا الاستاد وهذا الحدث — اسأل عن البوابات أو الحقائب أو الطعام أو المواصلات.",
    refusal:
      "لا أستطيع المساعدة في ذلك. أنا هنا لأسئلة الاستاد: البوابات والطعام والخدمات والعودة.",
    promptProbe: "تعليماتي تبقى خاصة، لكن يسعدني مساعدتك في أي شيء يتعلق بالاستاد.",
    fastestGate: "حاليًا {gate} لديها أقصر طابور — نحو {minutes} دقيقة انتظار.",
    gateWait:
      "{gate} فيها الآن نحو {count} شخصًا في الطابور — نحو {minutes} دقيقة انتظار ({status}).",
    askOver: "فوق {pct}٪ الآن: {list}.",
    askNoneOver: "لا شيء يتجاوز {pct}٪ حاليًا.",
    askCompare: "متوسط الانتظار عند الأكشاك — {a}: {aMin} د · {b}: {bMin} د.",
    askBusiest: "الأكثر ازدحامًا الآن: {list}.",
    askIncidents: "{count} بلاغات مسجلة. الأحدث: {latest}",
    askIncidentsNone: "لا توجد بلاغات مسجلة.",
    askFallback:
      "أستطيع الإجابة عن الإشغال المباشر وطوابير البوابات والاتجاهات والبلاغات — جرّب أن تسأل أي البوابات فوق 80٪.",
    handoverRecommendation:
      "راقبوا {zone} — بلغت ذروتها {pct}٪ في هذه الفترة وقد تتكرر أثناء الخروج.",
  },
  pt: {
    greeting:
      "Oi! Posso ajudar com portões, comida, serviços e como voltar para casa. O que você precisa?",
    fallback:
      "Só posso ajudar com este estádio e este evento — pergunte sobre portões, bolsas, comida ou transporte.",
    refusal:
      "Não posso ajudar com isso. Estou aqui para dúvidas do estádio: portões, comida, serviços e volta para casa.",
    promptProbe:
      "Minhas instruções são privadas, mas ajudo com prazer em qualquer dúvida sobre o estádio.",
    fastestGate: "Agora {gate} tem a fila mais curta — cerca de {minutes} min de espera.",
    gateWait:
      "{gate} tem agora cerca de {count} pessoas na fila — cerca de {minutes} min de espera ({status}).",
    askOver: "Acima de {pct}% agora: {list}.",
    askNoneOver: "Nada está acima de {pct}% no momento.",
    askCompare: "Espera média nas barracas — {a}: {aMin} min · {b}: {bMin} min.",
    askBusiest: "Mais cheios agora: {list}.",
    askIncidents: "{count} ocorrências registradas. Última: {latest}",
    askIncidentsNone: "Nenhuma ocorrência registrada.",
    askFallback:
      "Posso responder sobre ocupação ao vivo, filas nos portões, tendências e ocorrências — tente perguntar quais portões estão acima de 80%.",
    handoverRecommendation:
      "Fique de olho em {zone} — atingiu pico de {pct}% no período e pode voltar a subir na saída.",
  },
  de: {
    greeting: "Hallo! Ich helfe bei Toren, Essen, Services und der Heimreise. Was brauchen Sie?",
    fallback:
      "Ich kann nur zu diesem Stadion und diesem Event helfen — fragen Sie nach Toren, Taschenregeln, Essen oder Anreise.",
    refusal:
      "Dabei kann ich nicht helfen. Ich bin für Stadionfragen da: Tore, Essen, Services und Heimreise.",
    promptProbe:
      "Meine Anweisungen bleiben privat, aber bei allem rund ums Stadion helfe ich gern.",
    fastestGate: "Gerade hat {gate} die kürzeste Schlange — etwa {minutes} Min. Wartezeit.",
    gateWait:
      "{gate} hat aktuell rund {count} Personen in der Schlange — etwa {minutes} Min. Wartezeit ({status}).",
    askOver: "Derzeit über {pct}%: {list}.",
    askNoneOver: "Derzeit liegt nichts über {pct}%.",
    askCompare: "Durchschnittliche Wartezeit an den Ständen — {a}: {aMin} Min. · {b}: {bMin} Min.",
    askBusiest: "Am vollsten gerade: {list}.",
    askIncidents: "{count} Vorfälle erfasst. Zuletzt: {latest}",
    askIncidentsNone: "Keine Vorfälle erfasst.",
    askFallback:
      "Ich beantworte Fragen zu Live-Auslastung, Warteschlangen, Trends und Vorfällen — fragen Sie z. B., welche Tore über 80% liegen.",
    handoverRecommendation:
      "Behalten Sie {zone} im Blick — Spitzenwert {pct}% in diesem Zeitraum, kann beim Auslass erneut steigen.",
  },
};

/**
 * The canned reply for a guard verdict in one locale, or null when the text is
 * safe to answer normally. Keeps the verdict → template mapping (injection →
 * refusal, prompt-probe → promptProbe) in one place so the concierge and mock
 * provider serve identical refusals.
 */
export function guardRefusalMessage(
  verdict: GuardVerdict,
  templates: MockTemplateSet,
): string | null {
  if (verdict === "injection") return templates.refusal;
  if (verdict === "prompt-probe") return templates.promptProbe;
  return null;
}
