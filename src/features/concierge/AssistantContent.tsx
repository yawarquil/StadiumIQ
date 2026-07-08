"use client";

import { useI18n } from "@/components/i18n/LocaleProvider";
import { ConciergeChat } from "./ConciergeChat";

/** Assistant page body (client so the heading localizes live). */
export function AssistantContent() {
  const { dict } = useI18n();

  return (
    <div className="mx-auto flex w-full max-w-2xl flex-col gap-6">
      <header className="flex flex-col gap-1.5">
        <h1 className="text-3xl font-black tracking-tight text-ink">{dict.assistant.title}</h1>
        <p className="text-base text-zinc-700">{dict.assistant.subtitle}</p>
      </header>
      <ConciergeChat />
    </div>
  );
}
