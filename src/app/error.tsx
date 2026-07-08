"use client";

import { TriangleAlert } from "lucide-react";
import { useI18n } from "@/components/i18n/LocaleProvider";

/**
 * App-level error boundary. Shows a localized recovery screen instead of a
 * blank page; `reset()` re-renders the failed segment. The error object is
 * intentionally not rendered — no stack traces or internals reach users
 * (SECURITY.md → error handling).
 */
export default function ErrorBoundary({ reset }: { readonly reset: () => void }) {
  const { dict } = useI18n();
  return (
    <main id="main" className="flex flex-1 flex-col items-center justify-center gap-4 px-6 py-24">
      <TriangleAlert size={40} aria-hidden="true" className="text-alert" />
      <h1 className="text-3xl font-black tracking-tight">{dict.errors.genericTitle}</h1>
      <p className="max-w-md text-center text-base opacity-80">{dict.errors.genericBody}</p>
      <button
        type="button"
        onClick={reset}
        className="mt-2 inline-flex min-h-11 items-center rounded-lg bg-brand px-5 text-sm font-semibold text-white transition-colors hover:bg-brand/90"
      >
        {dict.common.retry}
      </button>
    </main>
  );
}
