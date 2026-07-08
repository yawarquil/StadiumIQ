"use client";

import { useState } from "react";
import { CheckCircle2, Languages, Megaphone, TriangleAlert } from "lucide-react";
import { type AnnounceResult } from "@/lib/ai/announce";
import { formatMessage } from "@/lib/i18n";
import { LOCALES, LOCALE_DISPLAY_NAMES, type Locale } from "@/lib/i18n/types";
import { dirFor } from "@/lib/i18n";
import { useI18n } from "@/components/i18n/LocaleProvider";

/**
 * PA Announcement Studio: compose in English → AI generates six locales +
 * tone check → ops reviews → broadcast to every fan surface via the shared
 * telemetry stream. The full loop is exercised by e2e tests.
 */
export function PaStudio() {
  const { dict } = useI18n();
  const [draft, setDraft] = useState("");
  const [result, setResult] = useState<AnnounceResult | null>(null);
  const [phase, setPhase] = useState<"idle" | "generating" | "review" | "broadcasting" | "sent">(
    "idle",
  );
  const [error, setError] = useState<string | null>(null);

  const generate = async (): Promise<void> => {
    if (draft.trim().length < 5 || phase === "generating") return;
    setPhase("generating");
    setError(null);
    try {
      const response = await fetch("/api/ai/announce", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: draft.trim() }),
      });
      if (!response.ok) {
        setError(dict.errors.aiUnavailable);
        setPhase("idle");
        return;
      }
      const body = (await response.json()) as { result: AnnounceResult };
      setResult(body.result);
      setPhase("review");
    } catch {
      setError(dict.errors.aiUnavailable);
      setPhase("idle");
    }
  };

  const broadcast = async (): Promise<void> => {
    if (!result || phase === "broadcasting") return;
    setPhase("broadcasting");
    setError(null);
    try {
      const response = await fetch("/api/announcements/broadcast", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ translations: result.translations }),
      });
      if (!response.ok) {
        setError(dict.errors.genericBody);
        setPhase("review");
        return;
      }
      setPhase("sent");
    } catch {
      setError(dict.errors.genericBody);
      setPhase("review");
    }
  };

  return (
    <div className="mx-auto flex w-full max-w-4xl flex-col gap-6">
      <h1 className="text-2xl font-black tracking-tight">{dict.ops.announcementsTitle}</h1>

      <div className="flex flex-col gap-1.5">
        <label htmlFor="pa-draft" className="text-sm font-semibold">
          {dict.ops.composeAnnouncement}
        </label>
        <textarea
          id="pa-draft"
          value={draft}
          onChange={(event) => {
            setDraft(event.target.value);
            setPhase("idle");
            setResult(null);
          }}
          placeholder={dict.ops.composePlaceholder}
          rows={3}
          maxLength={300}
          className="rounded-lg border border-edge bg-surface px-3 py-2.5 text-sm text-cloud placeholder:text-cloud-muted"
        />
        <p className="text-xs text-cloud-muted">
          {formatMessage(dict.ops.charCount, { count: draft.length })}
        </p>
      </div>

      {error !== null && (
        <p role="alert" className="text-sm font-medium text-alert">
          {error}
        </p>
      )}

      <button
        type="button"
        onClick={() => {
          void generate();
        }}
        disabled={draft.trim().length < 5 || phase === "generating"}
        className="flex min-h-11 w-fit items-center gap-2 rounded-lg bg-live px-5 text-sm font-bold text-ink transition-opacity disabled:opacity-40"
      >
        <Languages size={16} aria-hidden="true" />
        {phase === "generating" ? dict.common.loading : dict.ops.generateTranslations}
      </button>

      {result && (phase === "review" || phase === "broadcasting" || phase === "sent") && (
        <section aria-labelledby="review-heading" className="flex flex-col gap-4">
          <h2 id="review-heading" className="text-lg font-bold">
            {dict.ops.reviewTranslations}
          </h2>

          <div
            className={`flex items-start gap-2 rounded-lg border px-4 py-3 text-sm ${
              result.toneCheck.verdict === "clear"
                ? "border-emerald-800 bg-emerald-950 text-emerald-200"
                : "border-amber-700 bg-amber-950 text-amber-200"
            }`}
          >
            {result.toneCheck.verdict === "clear" ? (
              <CheckCircle2 size={16} aria-hidden="true" className="mt-0.5 shrink-0" />
            ) : (
              <TriangleAlert size={16} aria-hidden="true" className="mt-0.5 shrink-0" />
            )}
            <div>
              <p className="font-semibold">{dict.ops.toneCheck}</p>
              {result.toneCheck.notes.length > 0 && (
                <ul className="mt-1 list-inside list-disc">
                  {result.toneCheck.notes.map((note) => (
                    <li key={note}>{note}</li>
                  ))}
                </ul>
              )}
            </div>
          </div>

          <ul className="grid gap-3 sm:grid-cols-2">
            {LOCALES.map((locale: Locale) => (
              <li key={locale} className="rounded-lg border border-edge bg-surface px-4 py-3">
                <p className="flex items-baseline justify-between gap-2">
                  <span className="text-xs font-bold uppercase tracking-wider text-cloud-muted">
                    {LOCALE_DISPLAY_NAMES[locale]}
                  </span>
                  <span className="font-mono text-xs text-cloud-muted">
                    {formatMessage(dict.ops.charCount, {
                      count: result.translations[locale].length,
                    })}
                  </span>
                </p>
                <p dir={dirFor(locale)} lang={locale} className="mt-1.5 text-sm">
                  {result.translations[locale]}
                </p>
              </li>
            ))}
          </ul>

          {phase === "sent" ? (
            <p
              role="status"
              className="flex items-center gap-2 rounded-lg border border-emerald-800 bg-emerald-950 px-4 py-3 text-sm font-semibold text-emerald-200"
            >
              <CheckCircle2 size={16} aria-hidden="true" />
              {dict.ops.broadcasted}
            </p>
          ) : (
            <button
              type="button"
              onClick={() => {
                void broadcast();
              }}
              disabled={phase === "broadcasting"}
              className="flex min-h-11 w-fit items-center gap-2 rounded-lg bg-gold px-5 text-sm font-bold text-ink transition-opacity disabled:opacity-40"
            >
              <Megaphone size={16} aria-hidden="true" />
              {phase === "broadcasting" ? dict.common.loading : dict.ops.broadcast}
            </button>
          )}
        </section>
      )}
    </div>
  );
}
