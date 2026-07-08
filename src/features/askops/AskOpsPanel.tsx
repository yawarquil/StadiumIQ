"use client";

import { useState } from "react";
import { MessageCircleQuestion, Send } from "lucide-react";
import { type AskOpsAnswer } from "@/lib/ai/askOps";
import { useI18n } from "@/components/i18n/LocaleProvider";
import { BarChart } from "@/components/BarChart";

/** Ops Copilot: natural-language questions over live telemetry. */
export function AskOpsPanel() {
  const { dict, locale } = useI18n();
  const [question, setQuestion] = useState("");
  const [exchanges, setExchanges] = useState<
    readonly { readonly question: string; readonly result: AskOpsAnswer }[]
  >([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Localized starter prompts — each routes to a distinct copilot intent
  // (threshold scan, comparison, incident log) in every supported language.
  const suggestions = [
    dict.ops.askSuggestion1,
    dict.ops.askSuggestion2,
    dict.ops.askSuggestion3,
  ];

  const ask = async (text: string): Promise<void> => {
    const trimmed = text.trim();
    if (trimmed.length < 3 || busy) return;
    setBusy(true);
    setError(null);
    try {
      const response = await fetch("/api/ai/ask-ops", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ question: trimmed, locale }),
      });
      if (!response.ok) {
        setError(dict.errors.aiUnavailable);
        return;
      }
      const result = (await response.json()) as AskOpsAnswer;
      setExchanges((current) => [{ question: trimmed, result }, ...current].slice(0, 6));
      setQuestion("");
    } catch {
      setError(dict.errors.aiUnavailable);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-6">
      <header className="flex flex-col gap-1">
        <h1 className="text-2xl font-black tracking-tight">{dict.ops.askOpsTitle}</h1>
        <p className="text-sm text-cloud-muted">{dict.ops.askOpsHint}</p>
      </header>

      <form
        onSubmit={(event) => {
          event.preventDefault();
          void ask(question);
        }}
        className="flex items-end gap-2"
      >
        <div className="flex flex-1 flex-col gap-1.5">
          <label htmlFor="askops-input" className="sr-only">
            {dict.ops.askOpsTitle}
          </label>
          <input
            id="askops-input"
            type="text"
            value={question}
            onChange={(event) => {
              setQuestion(event.target.value);
            }}
            placeholder={dict.ops.askOpsPlaceholder}
            maxLength={300}
            className="min-h-11 rounded-lg border border-edge bg-surface px-3 text-sm text-cloud placeholder:text-cloud-muted"
          />
        </div>
        <button
          type="submit"
          aria-label={dict.common.send}
          disabled={question.trim().length < 3 || busy}
          className="flex h-11 w-11 items-center justify-center rounded-lg bg-live text-ink transition-opacity disabled:opacity-40"
        >
          <Send size={17} aria-hidden="true" className="rtl:-scale-x-100" />
        </button>
      </form>

      {exchanges.length === 0 && (
        <div className="flex flex-wrap gap-2">
          {suggestions.map((suggestion) => (
            <button
              key={suggestion}
              type="button"
              onClick={() => {
                void ask(suggestion);
              }}
              className="min-h-11 rounded-full border border-edge bg-surface px-4 text-sm text-cloud-muted transition-colors hover:border-live hover:text-live"
            >
              {suggestion}
            </button>
          ))}
        </div>
      )}

      {error !== null && (
        <p role="alert" className="text-sm font-medium text-alert">
          {error}
        </p>
      )}
      {busy && (
        <p role="status" className="text-sm text-cloud-muted">
          {dict.common.loading}
        </p>
      )}

      <ul className="flex flex-col gap-4" aria-label={dict.ops.askOpsTitle}>
        {exchanges.map((exchange) => (
          <li
            key={`${exchange.question}::${exchange.result.answer}`}
            className="rounded-lg border border-edge bg-surface px-4 py-3"
          >
            <p className="flex items-center gap-2 text-sm font-semibold text-cloud-muted">
              <MessageCircleQuestion size={15} aria-hidden="true" />
              {exchange.question}
            </p>
            <p className="mt-2 text-sm">{exchange.result.answer}</p>
            {exchange.result.chart && exchange.result.chart.bars.length > 0 && (
              <div className="mt-3">
                <BarChart data={exchange.result.chart} />
              </div>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}
