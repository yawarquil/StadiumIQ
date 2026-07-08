import { cookies } from "next/headers";
import { type ReactNode } from "react";
import { SESSION_COOKIE_NAME, verifySessionToken } from "@/lib/auth/session";
import { VolunteerChrome } from "@/features/volunteer/VolunteerChrome";

/** Layout guarding the volunteer surface. */
export default async function VolunteerLayout({ children }: Readonly<{ children: ReactNode }>) {
  // Middleware already enforced RBAC; this read only personalizes the chrome.
  const token = (await cookies()).get(SESSION_COOKIE_NAME)?.value;
  const session = token === undefined ? null : await verifySessionToken(token);

  return (
    <VolunteerChrome userName={session?.name ?? null} post={session?.post ?? "gate-c"}>
      {children}
    </VolunteerChrome>
  );
}
