import { type Metadata } from "next";
import { NavigatePlanner } from "@/features/nav-ui/NavigatePlanner";

/** Per-route <title> for /navigate — congestion-aware wayfinding. */
export const metadata: Metadata = { title: "Navigate" };

/** Route: /navigate — congestion-aware wayfinding. */
export default function NavigatePage() {
  return <NavigatePlanner />;
}
