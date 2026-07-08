"use client";

import { useState } from "react";
import { type AnnounceResult } from "@/lib/ai/announce";
import { postJson } from "@/lib/api/client";
import { useI18n } from "@/components/i18n/LocaleProvider";

/** The PA Studio workflow phases: compose → generate → review → broadcast → sent. */
export type PaPhase = "idle" | "generating" | "review" | "broadcasting" | "sent";

/** State + actions for the PA Studio, so the component renders the phase machine rather than driving it. */
export interface PaStudio {
  readonly draft: string;
  readonly editDraft: (text: string) => void;
  readonly result: AnnounceResult | null;
  readonly phase: PaPhase;
  readonly error: string | null;
  readonly generate: () => Promise<void>;
  readonly broadcast: () => Promise<void>;
}

/**
 * PA Studio workflow, extracted from the panel so the two network steps and
 * their phase transitions live in one testable place and the component stays a
 * declarative view of `phase`.
 */
export function usePaStudio(): PaStudio {
  const { dict } = useI18n();
  const [draft, setDraft] = useState("");
  const [result, setResult] = useState<AnnounceResult | null>(null);
  const [phase, setPhase] = useState<PaPhase>("idle");
  const [error, setError] = useState<string | null>(null);

  const editDraft = (text: string): void => {
    setDraft(text);
    setPhase("idle");
    setResult(null);
  };

  const generate = async (): Promise<void> => {
    if (draft.trim().length < 5 || phase === "generating") return;
    setPhase("generating");
    setError(null);
    const outcome = await postJson<{ result: AnnounceResult }>("/api/ai/announce", {
      text: draft.trim(),
    });
    if (!outcome.ok) {
      setError(dict.errors.aiUnavailable);
      setPhase("idle");
      return;
    }
    setResult(outcome.data.result);
    setPhase("review");
  };

  const broadcast = async (): Promise<void> => {
    if (!result || phase === "broadcasting") return;
    setPhase("broadcasting");
    setError(null);
    const outcome = await postJson("/api/announcements/broadcast", {
      translations: result.translations,
    });
    if (!outcome.ok) {
      setError(dict.errors.genericBody);
      setPhase("review");
      return;
    }
    setPhase("sent");
  };

  return { draft, editDraft, result, phase, error, generate, broadcast };
}
