import { cookies } from "next/headers";
import { type ReactNode } from "react";
import { SESSION_COOKIE_NAME, verifySessionToken } from "@/lib/auth/session";
import { OpsShell } from "@/features/ops/OpsShell";

/** Layout guarding the staff ops surfaces. */
export default async function OpsLayout({ children }: Readonly<{ children: ReactNode }>) {
  // Middleware has already enforced RBAC; this read only personalizes the UI.
  const token = (await cookies()).get(SESSION_COOKIE_NAME)?.value;
  const session = token === undefined ? null : await verifySessionToken(token);

  return <OpsShell userName={session?.name ?? null}>{children}</OpsShell>;
}
