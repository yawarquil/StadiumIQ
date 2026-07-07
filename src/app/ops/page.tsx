import { type Metadata } from "next";
import { OpsDashboard } from "@/features/ops/OpsDashboard";

export const metadata: Metadata = { title: "Ops Command Center" };

export default function OpsPage() {
  return <OpsDashboard />;
}
