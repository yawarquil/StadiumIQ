"use client";

import { useI18n } from "@/components/i18n/LocaleProvider";

/**
 * First focusable element on every page. Localized like everything else —
 * a Spanish or Arabic screen-reader user hears the skip affordance in their
 * own language (rendered inside LocaleProvider, hence a client component).
 */
export function SkipLink() {
  const { dict } = useI18n();
  return (
    <a
      href="#main"
      className="sr-only focus:not-sr-only focus:absolute focus:start-4 focus:top-4 focus:z-50 focus:rounded focus:bg-surface focus:px-4 focus:py-2 focus:font-medium focus:text-blue-800 focus:shadow-lg"
    >
      {dict.a11y.skipToContent}
    </a>
  );
}
