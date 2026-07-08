"use client";

import { VolunteerHub } from "@/features/volunteer/VolunteerHub";
import { useVolunteerPost } from "@/features/volunteer/VolunteerChrome";

/** Route: /volunteer — gate hub + incident reporting. */
export default function VolunteerPage() {
  const post = useVolunteerPost();
  return <VolunteerHub post={post} />;
}
