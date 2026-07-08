"use client";

import { useEffect, useRef, useState } from "react";
import { formatMessage } from "@/lib/i18n";
import { useDict } from "@/components/i18n/LocaleProvider";
import { useTelemetryStore } from "@/components/telemetry/store";
import { zoneDisplayName } from "@/lib/i18n/placeNames";

/**
 * Screen-reader announcer for new crowd alerts.
 *
 * Announces at most ONE alert per 30 seconds (WCAG-friendly throttling so
 * assistive tech isn't flooded by live telemetry), always the newest
 * unannounced alert. Visually hidden; role="status" (polite).
 */

/** Minimum gap between polite live-region updates, so SR users aren't flooded. */
export const ANNOUNCE_INTERVAL_MS = 30_000;

/** Throttled aria-live region announcing the newest telemetry change. */
export function LiveAnnouncer() {
  const dict = useDict();
  const alerts = useTelemetryStore((state) => state.alerts);
  const [message, setMessage] = useState("");
  const announcedIds = useRef(new Set<string>());
  const lastAnnouncedAt = useRef(0);
  const pendingTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    const newest = alerts.find((alert) => !alert.resolved && !announcedIds.current.has(alert.id));
    if (!newest) return;

    const announce = (): void => {
      announcedIds.current.add(newest.id);
      lastAnnouncedAt.current = Date.now();
      setMessage(
        `${dict.alerts.newAlert}: ${formatMessage(dict.alerts.overCapacity, {
          zone: zoneDisplayName(dict, newest.zoneId),
          pct: newest.latestPct,
        })}`,
      );
    };

    const elapsed = Date.now() - lastAnnouncedAt.current;
    if (elapsed >= ANNOUNCE_INTERVAL_MS) {
      announce();
      return;
    }
    if (pendingTimer.current !== null) return;
    pendingTimer.current = setTimeout(() => {
      pendingTimer.current = null;
      announce();
    }, ANNOUNCE_INTERVAL_MS - elapsed);

    return () => {
      if (pendingTimer.current !== null) {
        clearTimeout(pendingTimer.current);
        pendingTimer.current = null;
      }
    };
  }, [alerts, dict]);

  return (
    <div role="status" aria-live="polite" className="sr-only">
      {message}
    </div>
  );
}
