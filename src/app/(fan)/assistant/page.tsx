import { type Metadata } from "next";
import { AssistantContent } from "@/features/concierge/AssistantContent";

export const metadata: Metadata = { title: "Stadium Assistant" };

export default function AssistantPage() {
  return <AssistantContent />;
}
