"use client";

import { useCallback, useRef, useState } from "react";
import { useI18n } from "@/components/i18n/LocaleProvider";
import { readChatStream } from "./sseClient";

/**
 * Concierge chat state machine: send → stream chunks into the pending
 * assistant message → done/error. History is session-memory only (privacy:
 * nothing is persisted — see SECURITY.md).
 */

/** One message in the concierge transcript (user or assistant). */
export interface ConciergeMessage {
  readonly id: string;
  readonly role: "user" | "assistant";
  readonly text: string;
  readonly status: "done" | "streaming" | "error" | "rate-limited";
  /** Present on rate-limited errors. */
  readonly retryAfterSeconds?: number;
}

interface ConciergeChatApi {
  readonly messages: readonly ConciergeMessage[];
  readonly isStreaming: boolean;
  readonly send: (text: string) => Promise<void>;
  readonly stop: () => void;
  readonly clear: () => void;
}

let nextId = 0;
function makeId(): string {
  nextId += 1;
  return `msg-${nextId}`;
}

/** Streaming concierge chat state machine, isolated from its view. */
export function useConciergeChat(): ConciergeChatApi {
  const { locale } = useI18n();
  const [messages, setMessages] = useState<readonly ConciergeMessage[]>([]);
  const [isStreaming, setIsStreaming] = useState(false);
  const abortRef = useRef<AbortController | null>(null);

  const updateMessage = useCallback((id: string, patch: Partial<ConciergeMessage>) => {
    setMessages((current) =>
      current.map((message) => (message.id === id ? { ...message, ...patch } : message)),
    );
  }, []);

  const send = useCallback(
    async (text: string) => {
      const trimmed = text.trim();
      if (trimmed.length === 0 || abortRef.current !== null) return;

      const history = messages
        .filter((message) => message.status === "done")
        .slice(-8)
        .map((message) => ({ role: message.role, content: message.text }));

      const userMessage: ConciergeMessage = {
        id: makeId(),
        role: "user",
        text: trimmed,
        status: "done",
      };
      const assistantId = makeId();
      setMessages((current) => [
        ...current,
        userMessage,
        { id: assistantId, role: "assistant", text: "", status: "streaming" },
      ]);
      setIsStreaming(true);

      const controller = new AbortController();
      abortRef.current = controller;

      try {
        const response = await fetch("/api/ai/chat", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ message: trimmed, locale, history }),
          signal: controller.signal,
        });

        if (response.status === 429) {
          const retryAfter = Number(response.headers.get("Retry-After") ?? "30");
          updateMessage(assistantId, {
            status: "rate-limited",
            retryAfterSeconds: Number.isFinite(retryAfter) ? retryAfter : 30,
          });
          return;
        }
        if (!response.ok || !response.body) {
          updateMessage(assistantId, { status: "error" });
          return;
        }

        let streamed = "";
        let finished = false;
        for await (const event of readChatStream(response)) {
          if (event.type === "chunk" && event.text !== undefined) {
            streamed += event.text;
            updateMessage(assistantId, { text: streamed });
          } else if (event.type === "done") {
            finished = true;
            updateMessage(assistantId, { status: "done" });
          } else if (event.type === "error") {
            finished = true;
            updateMessage(assistantId, { status: "error" });
          }
        }
        if (!finished) {
          updateMessage(assistantId, { status: streamed.length > 0 ? "done" : "error" });
        }
      } catch {
        updateMessage(assistantId, { status: "error" });
      } finally {
        abortRef.current = null;
        setIsStreaming(false);
      }
    },
    [locale, messages, updateMessage],
  );

  const stop = useCallback(() => {
    abortRef.current?.abort();
  }, []);

  const clear = useCallback(() => {
    abortRef.current?.abort();
    setMessages([]);
  }, []);

  return { messages, isStreaming, send, stop, clear };
}
