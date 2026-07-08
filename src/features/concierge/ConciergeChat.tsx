"use client";

import { useState } from "react";
import { CircleStop, Eraser, SendHorizonal, Sparkles } from "lucide-react";
import { formatMessage } from "@/lib/i18n";
import { useI18n } from "@/components/i18n/LocaleProvider";
import { useConciergeChat, type ConciergeMessage } from "./useConciergeChat";

/**
 * Fan-facing streaming chat. Suggested questions seed the conversation;
 * answers stream chunk by chunk; failures degrade to labeled error bubbles.
 * A visually-hidden status region announces when an answer is ready
 * (streaming text itself is not live-announced to avoid flooding SRs).
 */
export function ConciergeChat() {
  const { dict } = useI18n();
  const { messages, isStreaming, send, stop, clear } = useConciergeChat();
  const [draft, setDraft] = useState("");

  const suggestions = [
    dict.assistant.suggested1,
    dict.assistant.suggested2,
    dict.assistant.suggested3,
    dict.assistant.suggested4,
  ];

  const onSubmit = (event: { preventDefault: () => void }): void => {
    event.preventDefault();
    if (draft.trim().length === 0 || isStreaming) return;
    void send(draft);
    setDraft("");
  };

  const lastAssistant = [...messages].reverse().find((message) => message.role === "assistant");

  return (
    <div className="flex w-full max-w-2xl flex-col gap-4">
      <div className="sr-only" role="status" aria-live="polite">
        {isStreaming ? dict.assistant.thinking : lastAssistant?.status === "done" ? "✓" : ""}
      </div>

      {messages.length === 0 ? (
        <div className="flex flex-col gap-2" aria-label={dict.assistant.subtitle}>
          {suggestions.map((suggestion) => (
            <button
              key={suggestion}
              type="button"
              onClick={() => {
                void send(suggestion);
              }}
              className="flex min-h-11 items-center gap-2.5 rounded-xl border border-zinc-200 bg-white px-4 py-2.5 text-start text-sm font-medium text-ink shadow-sm transition-colors hover:border-pitch hover:text-pitch"
            >
              <Sparkles size={15} aria-hidden="true" className="shrink-0 text-pitch" />
              {suggestion}
            </button>
          ))}
        </div>
      ) : (
        <ul className="flex flex-col gap-3" aria-label={dict.assistant.title}>
          {messages.map((message) => (
            <MessageBubble key={message.id} message={message} />
          ))}
        </ul>
      )}

      <form onSubmit={onSubmit} className="flex items-end gap-2">
        <label htmlFor="concierge-input" className="sr-only">
          {dict.assistant.inputLabel}
        </label>
        <textarea
          id="concierge-input"
          value={draft}
          onChange={(event) => {
            setDraft(event.target.value);
          }}
          onKeyDown={(event) => {
            if (event.key === "Enter" && !event.shiftKey) {
              event.preventDefault();
              onSubmit(event);
            }
          }}
          placeholder={dict.assistant.inputPlaceholder}
          maxLength={2000}
          rows={2}
          className="min-h-11 flex-1 resize-none rounded-xl border border-zinc-300 bg-white px-4 py-2.5 text-sm text-ink placeholder:text-zinc-500"
        />
        {isStreaming ? (
          <button
            type="button"
            onClick={stop}
            aria-label={dict.common.cancel}
            className="flex h-11 w-11 items-center justify-center rounded-xl border border-zinc-300 bg-white text-ink transition-colors hover:border-red-500 hover:text-red-600"
          >
            <CircleStop size={18} aria-hidden="true" />
          </button>
        ) : (
          <button
            type="submit"
            aria-label={dict.common.send}
            disabled={draft.trim().length === 0}
            className="flex h-11 w-11 items-center justify-center rounded-xl bg-pitch text-white transition-colors hover:bg-pitch/90 disabled:opacity-40"
          >
            <SendHorizonal size={18} aria-hidden="true" className="rtl:-scale-x-100" />
          </button>
        )}
        {messages.length > 0 && !isStreaming && (
          <button
            type="button"
            onClick={clear}
            aria-label={dict.assistant.clearChat}
            className="flex h-11 w-11 items-center justify-center rounded-xl border border-zinc-300 bg-white text-zinc-600 transition-colors hover:text-ink"
          >
            <Eraser size={18} aria-hidden="true" />
          </button>
        )}
      </form>
      <p className="text-xs text-zinc-600">{dict.assistant.disclaimer}</p>
    </div>
  );
}

function MessageBubble({ message }: { readonly message: ConciergeMessage }) {
  const { dict } = useI18n();

  if (message.role === "user") {
    return (
      <li className="ms-auto max-w-[85%] rounded-2xl rounded-ee-md bg-pitch px-4 py-2.5 text-sm font-medium text-white">
        {message.text}
      </li>
    );
  }

  return (
    <li className="me-auto max-w-[85%] rounded-2xl rounded-es-md border border-zinc-200 bg-white px-4 py-2.5 text-sm text-ink shadow-sm">
      {message.text.length > 0 && <p className="whitespace-pre-wrap">{message.text}</p>}
      {message.status === "streaming" && (
        <span
          aria-hidden="true"
          className="live-dot ms-1 inline-block h-3 w-1.5 rounded-sm bg-pitch align-text-bottom"
        />
      )}
      {message.status === "error" && (
        <p className="mt-1 text-xs font-medium text-red-700">{dict.errors.aiUnavailable}</p>
      )}
      {message.status === "rate-limited" && (
        <p className="mt-1 text-xs font-medium text-red-700">
          {formatMessage(dict.errors.rateLimited, {
            seconds: message.retryAfterSeconds ?? 30,
          })}
        </p>
      )}
    </li>
  );
}
