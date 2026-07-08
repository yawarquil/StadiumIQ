import { type Metadata } from "next";
import { ConcessionsPanel } from "@/features/concessions/ConcessionsPanel";

/** Per-route <title> for /food — queue-aware concessions. */
export const metadata: Metadata = { title: "Food & drink" };

/** Route: /food — queue-aware concessions. */
export default function FoodPage() {
  return <ConcessionsPanel />;
}
