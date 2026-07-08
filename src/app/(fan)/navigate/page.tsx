import { type Metadata } from "next";
import { NavigatePlanner } from "@/features/nav-ui/NavigatePlanner";

export const metadata: Metadata = { title: "Navigate" };

export default function NavigatePage() {
  return <NavigatePlanner />;
}
