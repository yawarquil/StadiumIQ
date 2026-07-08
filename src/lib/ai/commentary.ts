import { type MatchEvent, type MatchTeam } from "@/lib/simulation/timeline";

/**
 * AI match commentary in three personas. Deterministic templates keyed by
 * event type × persona so the same timeline always narrates identically
 * (offline mode + Gemini fallback). Team names come from the dictionary at
 * render time; this layer stays locale-neutral and returns a template with a
 * {team}/{player} slot the UI fills.
 */

export type CommentaryPersona = "neutral" | "hype" | "tactical";

export interface CommentaryLine {
  readonly eventKey: string;
  readonly persona: CommentaryPersona;
  readonly text: string;
}

type TemplateMap = Partial<Record<MatchEvent["type"], Record<CommentaryPersona, string>>>;

const TEMPLATES: TemplateMap = {
  kickoff: {
    neutral: "We're under way in the Final. {team} get the match started.",
    hype: "HERE. WE. GO! The Final is live and {team} kick us off — buckle up!",
    tactical: "Kickoff. Watch the opening press — {team} look to set the tempo early.",
  },
  goal: {
    neutral: "Goal. {player} scores for {team}.",
    hype: "GOOOAL! {player} buries it for {team} — the stadium is ERUPTING!",
    tactical:
      "{player} finishes for {team} — clinical, and the byproduct of pulling the back line out of shape.",
  },
  "yellow-card": {
    neutral: "Yellow card shown to {player} of {team}.",
    hype: "Into the book goes {player}! {team} walking the tightrope now!",
    tactical: "{player} booked — {team} must now manage that caution positionally.",
  },
  substitution: {
    neutral: "Substitution for {team}: fresh legs come on.",
    hype: "Change for {team} — a spark off the bench, let's see what they've got!",
    tactical: "{team} adjust: the substitution shifts their shape and reloads the wide areas.",
  },
  halftime: {
    neutral: "Halftime.",
    hype: "What a first half! Grab a breath — we're only getting started!",
    tactical: "Halftime — expect a tactical reset; whoever adapts the press wins the second half.",
  },
  "second-half-kickoff": {
    neutral: "The second half is under way.",
    hype: "Second half — LET'S GO! Forty-five more minutes of drama!",
    tactical: "Restart. Watch for an early tempo change out of the interval.",
  },
  "full-time": {
    neutral: "Full time. {team} are the world champions.",
    hype: "IT'S ALL OVER — {team} ARE CHAMPIONS OF THE WORLD! Scenes!",
    tactical: "Full time. {team} controlled the decisive phases — a deserved title.",
  },
};

/** True when this event produces spoken commentary (gate-surge does not). */
export function hasCommentary(eventType: MatchEvent["type"]): boolean {
  return Object.hasOwn(TEMPLATES, eventType);
}

/**
 * Build the commentary template for an event in a persona. Returns the raw
 * template (with {team}/{player} slots) plus the team for the UI to localize.
 * Null for events without commentary.
 */
export function commentaryTemplateFor(
  event: MatchEvent,
  persona: CommentaryPersona,
): {
  readonly template: string;
  readonly team: MatchTeam | null;
  readonly player: string | null;
} | null {
  const byPersona = TEMPLATES[event.type];
  if (!byPersona) return null;
  return {
    template: byPersona[persona],
    team: event.team ?? null,
    player: event.player ?? null,
  };
}
