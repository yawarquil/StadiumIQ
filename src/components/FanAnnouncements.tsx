"use client";

import { useEffect, useRef, useState } from "react";
import { Megaphone } from "lucide-react";
import { useI18n } from "@/components/i18n/LocaleProvider";
import { useTelemetryStore } from "@/components/telemetry/store";

/**
 * Fan-facing announcement feed, fed by the shared telemetry stream. The
 * newest broadcast shows as a banner in the viewer's language; new arrivals
 * are announced once, politely, to screen readers.
 */
export function FanAnnouncements() {
  const { dict, locale } = useI18n();
  const announcements = useTelemetryStore((state) => state.snapshot?.announcements);
  const [announced, setAnnounced] = useState("");
  const seenIds = useRef(new Set<string>());
  const first = announcements?.[0];

  useEffect(() => {
    if (!first) return;
    if (seenIds.current.has(first.id)) return;
    seenIds.current.add(first.id);
    setAnnounced(first.translations[locale]);
  }, [first, locale]);

  return (
    <>
      <div className="sr-only" role="status" aria-live="polite">
        {announced}
      </div>
      {first && (
        <section
          aria-label={dict.a11y.announcementFeed}
          className="border-b border-pitch/25 bg-pitch/10"
        >
          <div className="mx-auto flex w-full max-w-5xl items-start gap-3 px-4 py-2.5 sm:px-6">
            <Megaphone size={16} aria-hidden="true" className="mt-0.5 shrink-0 text-pitch" />
            <div className="flex flex-col">
              <span className="text-xs font-semibold uppercase tracking-wider text-pitch">
                {dict.announcements.source}
              </span>
              <p className="text-sm font-medium text-ink">{first.translations[locale]}</p>
            </div>
          </div>
        </section>
      )}
    </>
  );
}
