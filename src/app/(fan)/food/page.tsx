import { type Metadata } from "next";
import { ConcessionsPanel } from "@/features/concessions/ConcessionsPanel";

export const metadata: Metadata = { title: "Food & drink" };

export default function FoodPage() {
  return <ConcessionsPanel />;
}
