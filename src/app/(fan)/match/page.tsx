import { type Metadata } from "next";
import { MatchPanel } from "@/features/match/MatchPanel";

export const metadata: Metadata = { title: "Match center" };

export default function MatchPage() {
  return <MatchPanel />;
}
