"use client";

import { VolunteerHub } from "@/features/volunteer/VolunteerHub";
import { useVolunteerPost } from "@/features/volunteer/VolunteerChrome";

export default function VolunteerPage() {
  const post = useVolunteerPost();
  return <VolunteerHub post={post} />;
}
