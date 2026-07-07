import { type ReactNode } from "react";
import { OpsShell } from "@/features/ops/OpsShell";

export default function OpsLayout({ children }: Readonly<{ children: ReactNode }>) {
  return <OpsShell>{children}</OpsShell>;
}
