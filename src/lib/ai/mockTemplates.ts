import { type Locale } from "@/lib/i18n/types";

/**
 * Canned multilingual responses for the offline MockProvider.
 * Same key set and same {placeholders} in every locale — enforced by
 * mockTemplates.test.ts (mirroring the dictionary parity tests).
 */

export interface MockTemplateSet {
  readonly greeting: string;
  readonly fallback: string;
  readonly refusal: string;
  readonly promptProbe: string;
  readonly fastestGate: string;
  readonly gateWait: string;
}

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
  },
};
