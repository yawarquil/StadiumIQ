import { type Metadata } from "next";
import { PaStudio } from "@/features/announcements/PaStudio";

export const metadata: Metadata = { title: "PA Announcement Studio" };

export default function OpsAnnouncementsPage() {
  return <PaStudio />;
}
