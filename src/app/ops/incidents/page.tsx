import { type Metadata } from "next";
import { IncidentsPanel } from "@/features/incidents/IncidentsPanel";

/** Per-route <title> for /ops/incidents — AI triage. */
export const metadata: Metadata = { title: "Incidents" };

/** Route: /ops/incidents — AI triage. */
export default function OpsIncidentsPage() {
  return <IncidentsPanel />;
}
