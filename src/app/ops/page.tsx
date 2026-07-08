import { type Metadata } from "next";
import { OpsDashboard } from "@/features/ops/OpsDashboard";

/** Per-route <title> for /ops — command center dashboard. */
export const metadata: Metadata = { title: "Ops Command Center" };

/** Route: /ops — command center dashboard. */
export default function OpsPage() {
  return <OpsDashboard />;
}
