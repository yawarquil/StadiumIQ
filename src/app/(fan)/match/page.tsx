import { type Metadata } from "next";
import { MatchPanel } from "@/features/match/MatchPanel";

/** Per-route <title> for /match — scoreboard + AI commentary. */
export const metadata: Metadata = { title: "Match center" };

/** Route: /match — scoreboard + AI commentary. */
export default function MatchPage() {
  return <MatchPanel />;
}
