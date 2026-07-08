import { type Metadata } from "next";
import { IncidentsPanel } from "@/features/incidents/IncidentsPanel";

export const metadata: Metadata = { title: "Incidents" };

export default function OpsIncidentsPage() {
  return <IncidentsPanel />;
}
