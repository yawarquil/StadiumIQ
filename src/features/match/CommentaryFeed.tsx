"use client";

import { useEffect, useMemo, useState } from "react";
import { CircleDot, Goal, RectangleVertical, Repeat } from "lucide-react";
import { formatMessage } from "@/lib/i18n";
import { commentaryTemplateFor, type CommentaryPersona } from "@/lib/ai/commentary";
import { type MatchEvent, type MatchTeam } from "@/lib/simulation/timeline";
import { useI18n } from "@/components/i18n/LocaleProvider";

const EVENT_ICON: Partial<Record<MatchEvent["type"], typeof Goal>> = {
  goal: Goal,
  "yellow-card": RectangleVertical,
  substitution: Repeat,
};

/**
 * Reveals commentary line-by-line: as new events arrive from the stream, each
 * gets its persona line "typed" via a short reveal. A polite live region
 * carries only the newest revealed line (derived, not stored — it changes
 * exactly when a new line lands or the persona re-voices it), so screen
 * readers aren't flooded.
 */
export function CommentaryFeed({
  events,
  persona,
  teamName,
}: {
  readonly events: readonly MatchEvent[];
  readonly persona: CommentaryPersona;
  readonly teamName: (team: MatchTeam) => string;
}) {
  const { dict } = useI18n();
  const [revealedCount, setRevealedCount] = useState(0);
  const commentaryEvents = useMemo(
    () => events.filter((event) => commentaryTemplateFor(event, persona) !== null),
    [events, persona],
  );

  useEffect(() => {
    if (revealedCount >= commentaryEvents.length) return;
    const timer = setTimeout(() => {
      setRevealedCount((current) => Math.min(current + 1, commentaryEvents.length));
    }, 250);
    return () => {
      clearTimeout(timer);
    };
  }, [revealedCount, commentaryEvents.length]);

  const lineFor = (event: MatchEvent): string => {
    const built = commentaryTemplateFor(event, persona);
    if (!built) return "";
    return formatMessage(built.template, {
      team: built.team ? teamName(built.team) : "",
      player: built.player ?? "",
    });
  };

  const shown = commentaryEvents.slice(0, revealedCount).reverse();
  const newest = shown[0];

  if (commentaryEvents.length === 0) {
    return (
      <p className="rounded-lg border border-zinc-200 bg-white px-4 py-6 text-center text-sm text-zinc-600">
        {dict.match.noEventsYet}
      </p>
    );
  }

  return (
    <>
      <div className="sr-only" role="status" aria-live="polite">
        {newest ? lineFor(newest) : ""}
      </div>
      <ul className="flex flex-col gap-2">
        {shown.map((event, index) => {
          const Icon = EVENT_ICON[event.type] ?? CircleDot;
          return (
            <li
              key={`${event.type}-${event.matchClock}-${String(index)}`}
              className="flex items-start gap-3 rounded-lg border border-zinc-200 bg-white px-4 py-2.5"
            >
              <span className="mt-0.5 flex w-9 shrink-0 items-center gap-1 font-mono text-xs font-bold text-pitch">
                {event.matchClock}
              </span>
              <Icon size={16} aria-hidden="true" className="mt-0.5 shrink-0 text-zinc-500" />
              <span className="text-sm text-ink">{lineFor(event)}</span>
            </li>
          );
        })}
      </ul>
    </>
  );
}
