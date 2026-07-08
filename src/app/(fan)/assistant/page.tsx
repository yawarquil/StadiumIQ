import { type Metadata } from "next";
import { AssistantContent } from "@/features/concierge/AssistantContent";

/** Per-route <title> for /assistant — multilingual concierge. */
export const metadata: Metadata = { title: "Stadium Assistant" };

/** Route: /assistant — multilingual concierge. */
export default function AssistantPage() {
  return <AssistantContent />;
}
