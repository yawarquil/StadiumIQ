import { type Metadata } from "next";
import { AskOpsPanel } from "@/features/askops/AskOpsPanel";

export const metadata: Metadata = { title: "Ask Ops" };

export default function OpsAskPage() {
  return <AskOpsPanel />;
}
