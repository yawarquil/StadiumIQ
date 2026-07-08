"use client";

import { useMemo, useState } from "react";
import { type CommentaryPersona } from "@/lib/ai/commentary";
import { type MatchTeam } from "@/lib/simulation/timeline";
import { useI18n } from "@/components/i18n/LocaleProvider";
import { useTelemetryStore } from "@/components/telemetry/store";
import { CommentaryFeed } from "./CommentaryFeed";

/**
 * Live match center. Score, clock and event feed come from the shared
 * telemetry stream (the scripted timeline); AI commentary is generated
 * per-event in the chosen persona and revealed line-by-line as events land.
 */
export function MatchPanel() {
  const { dict } = useI18n();
  const snapshot = useTelemetryStore((state) => state.snapshot);
  const [persona, setPersona] = useState<CommentaryPersona>("neutral");

  const events = useMemo(() => snapshot?.events ?? [], [snapshot?.events]);
  const clock = snapshot?.clock.display ?? "–";

  const score = useMemo(() => {
    let blue = 0;
    let gold = 0;
    for (const event of events) {
      if (event.type !== "goal") continue;
      if (event.team === "blue") blue += 1;
      if (event.team === "gold") gold += 1;
    }
    return { blue, gold };
  }, [events]);

  const teamName = (team: MatchTeam): string =>
    team === "blue" ? dict.match.homeTeam : dict.match.awayTeam;

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-6">
      <header className="flex flex-col gap-1">
        <h1 className="text-3xl font-black tracking-tight text-ink">{dict.match.title}</h1>
      </header>

      <section
        aria-label={dict.match.scoreboard}
        className="flex items-center justify-center gap-6 rounded-2xl border border-zinc-200 bg-white px-6 py-6 shadow-sm"
      >
        <TeamScore name={dict.match.homeTeam} score={score.blue} accent="#1d4ed8" />
        <div className="flex flex-col items-center">
          <span className="font-mono text-3xl font-black tabular-nums text-ink">{clock}</span>
          <span className="text-xs uppercase tracking-wider text-zinc-500">
            {dict.match.matchClock}
          </span>
        </div>
        <TeamScore name={dict.match.awayTeam} score={score.gold} accent="#ca8a04" />
      </section>

      <section aria-labelledby="commentary-heading" className="flex flex-col gap-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 id="commentary-heading" className="text-lg font-bold text-ink">
            {dict.match.commentary}
          </h2>
          <div
            className="flex gap-1 rounded-lg border border-zinc-200 bg-white p-1"
            role="group"
            aria-label={dict.match.personaLabel}
          >
            {(["neutral", "hype", "tactical"] as const).map((option) => (
              <button
                key={option}
                type="button"
                aria-pressed={persona === option}
                onClick={() => {
                  setPersona(option);
                }}
                className={`min-h-11 rounded-md px-3 text-sm font-medium transition-colors ${
                  persona === option ? "bg-pitch text-white" : "text-zinc-700 hover:text-ink"
                }`}
              >
                {option === "neutral"
                  ? dict.match.personaNeutral
                  : option === "hype"
                    ? dict.match.personaHype
                    : dict.match.personaTactical}
              </button>
            ))}
          </div>
        </div>
        <CommentaryFeed events={events} persona={persona} teamName={teamName} />
      </section>
    </div>
  );
}

function TeamScore({
  name,
  score,
  accent,
}: {
  readonly name: string;
  readonly score: number;
  readonly accent: string;
}) {
  return (
    <div className="flex flex-1 flex-col items-center gap-1">
      <span
        aria-hidden="true"
        className="h-2 w-10 rounded-full"
        style={{ backgroundColor: accent }}
      />
      <span className="text-lg font-bold text-ink">{name}</span>
      <span className="font-mono text-4xl font-black tabular-nums text-ink">{score}</span>
    </div>
  );
}
