import { type Metadata } from "next";
import { PaStudio } from "@/features/announcements/PaStudio";

/** Per-route <title> for /ops/announcements — PA studio. */
export const metadata: Metadata = { title: "PA Announcement Studio" };

/** Route: /ops/announcements — PA studio. */
export default function OpsAnnouncementsPage() {
  return <PaStudio />;
}
