import { type Metadata } from "next";
import { AskOpsPanel } from "@/features/askops/AskOpsPanel";

/** Per-route <title> for /ops/ask — Ops Copilot. */
export const metadata: Metadata = { title: "Ask Ops" };

/** Route: /ops/ask — Ops Copilot. */
export default function OpsAskPage() {
  return <AskOpsPanel />;
}
